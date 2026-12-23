// ════════════════════════════════════════════════════════════════════════
// Почта: IMAP (чтение) + SMTP (отправка) прямо из Cloudflare Worker через
// cloudflare:sockets (TCP + TLS). Реализован практичный подмножество протоколов,
// достаточное для общего ящика: список входящих, чтение письма, отправка/ответ.
//
// Приём байтов: декодируем поток как latin1 (1 байт = 1 символ), чтобы не терять
// бинарные данные; charset конкретных MIME-частей применяем при разборе.
// ════════════════════════════════════════════════════════════════════════
import { connect } from "cloudflare:sockets";

const CRLF = "\r\n";
const enc = (s) => new TextEncoder().encode(s);                 // строка latin1/ascii → байты
function latin1ToBytes(s) {
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff;
  return b;
}
function bytesToLatin1(bytes) {
  const chunks = [];
  for (let i = 0; i < bytes.length; i += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  }
  return chunks.join("");
}

// ── низкоуровневое соединение ───────────────────────────────────────────
async function openTls(host, port) {
  const socket = connect({ hostname: host, port: Number(port) }, { secureTransport: "on", allowHalfOpen: false });
  await socket.opened;
  const writer = socket.writable.getWriter();
  const reader = socket.readable.getReader();
  return { socket, writer, reader, buf: "" };
}
async function sendLine(conn, line) {
  await conn.writer.write(enc(line + CRLF));
}
async function sendRaw(conn, str) {
  await conn.writer.write(latin1ToBytes(str));
}
async function readMore(conn) {
  let timer;
  const read = conn.reader.read();
  let result;
  try {
    result = conn.readTimeout ? await Promise.race([read, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("Истекло время ожидания IMAP")), conn.readTimeout);
    })]) : await read;
  } finally { clearTimeout(timer); }
  const { value, done } = result;
  if (done) return false;
  conn.buf += bytesToLatin1(value);
  return true;
}
async function closeConn(conn) {
  try { await conn.writer.close(); } catch {}
  try { await conn.reader.cancel(); } catch {}
  try { conn.socket.close(); } catch {}
}

// ════════════════════════ IMAP ════════════════════════
// Read protocol lines and literals incrementally, without rescanning a growing attachment.
async function readImapLine(conn) {
  let end;
  while ((end = conn.buf.indexOf(CRLF)) === -1) {
    if (!(await readMore(conn))) throw new Error("Соединение с IMAP прервано до ответа сервера");
  }
  const line = conn.buf.slice(0,end);
  conn.buf = conn.buf.slice(end+2);
  return line;
}
async function takeLiteralChunk(conn, remaining) {
  while (!conn.buf.length) {
    if (!(await readMore(conn))) throw new Error("Соединение с IMAP прервано во время чтения письма");
  }
  const length = Math.min(conn.buf.length,remaining);
  const chunk = conn.buf.slice(0,length);
  conn.buf = conn.buf.slice(length);
  return chunk;
}
async function readImapReply(conn, tag) {
  const chunks = [];
  for (;;) {
    const line = await readImapLine(conn);
    chunks.push(line+CRLF);
    const literal = /\{(\d+)\+?\}$/.exec(line);
    if (literal) {
      let remaining = Number(literal[1]);
      while (remaining > 0) {
        const chunk = await takeLiteralChunk(conn,remaining);
        chunks.push(chunk);
        remaining -= chunk.length;
      }
      continue;
    }
    if (line.startsWith(tag+" ")) {
      const status = /^(OK|NO|BAD)(?:\s+(.*))?$/i.exec(line.slice(tag.length+1));
      return {resp:chunks.join(""),status:status?.[1]?.toUpperCase() || "BAD",text:status?.[2] || ""};
    }
  }
}
async function imapCmd(conn, tag, command) {
  await sendLine(conn,`${tag} ${command}`);
  return readImapReply(conn,tag);
}

async function imapLogin(acc) {
  const conn = await openTls(acc.imap_host || "imap.yandex.ru", acc.imap_port || 993);
  conn.readTimeout = 10000;
  try {
    while (conn.buf.indexOf(CRLF) === -1) {
      if (!(await readMore(conn))) throw new Error("Соединение с IMAP прервано до приветствия сервера");
    }
    conn.buf = "";
    let tagN = 0;
    conn._tag = () => "A" + (++tagN);
    const login = acc.login || acc.email || "";
    const pass = acc.password || "";
    const r = await imapCmd(conn, conn._tag(), `LOGIN ${imapQuote(login)} ${imapQuote(pass)}`);
    if (r.status !== "OK") throw new Error("IMAP login failed: " + (r.text || r.status));
    return conn;
  } catch (error) {
    await closeConn(conn);
    throw error;
  }
}
function imapQuote(s) { return '"' + String(s).replace(/([\\"])/g, "\\$1") + '"'; }

// Декод имён папок IMAP (modified UTF-7) — Яндекс отдаёт «&BB4-…» для кириллицы.
function decodeImapUtf7(s) {
  return String(s).replace(/&([^-]*)-/g, (mm, b64) => {
    if (b64 === "") return "&";
    const b = b64.replace(/,/g, "/");
    const bytes = base64ToBytes(b + "===".slice((b.length + 3) % 4));
    let out = "";
    for (let i = 0; i + 1 < bytes.length; i += 2) out += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
    return out;
  });
}

// Список папок ящика (для боковой панели). raw — имя для SELECT, name — читаемое.
export async function imapFolders(acc) {
  const conn = await imapLogin(acc);
  try {
    const r = await imapCmd(conn, conn._tag(), `LIST "" "*"`);
    const folders = [];
    const re = /\* LIST \(([^)]*)\) "[^"]*" (?:"([^"]*)"|(\S+))\r\n/g;
    let m;
    while ((m = re.exec(r.resp)) !== null) {
      const flags = m[1];
      const raw = (m[2] != null ? m[2] : m[3]) || "";
      if (/\\Noselect/i.test(flags)) continue;
      folders.push({ raw, name: decodeImapUtf7(raw), flags });
    }
    return { folders };
  } finally {
    try { await imapCmd(conn, conn._tag(), "LOGOUT"); } catch {}
    await closeConn(conn);
  }
}

// Список писем в папке: `limit` штук, новые сверху. Пагинация: beforeSeq —
// грузим письма со sequence НИЖЕ указанного (для «показать ещё»).
export async function imapList(acc, { folder = "INBOX", limit = 30, beforeSeq = null } = {}) {
  const conn = await imapLogin(acc);
  try {
    const sel = await imapCmd(conn, conn._tag(), `SELECT ${imapQuote(folder)}`);
    if (sel.status !== "OK") throw new Error("Не удалось открыть папку: " + (sel.text || sel.status));
    const exM = sel.resp.match(/\* (\d+) EXISTS/);
    const total = exM ? parseInt(exM[1], 10) : 0;
    if (!total) return { total: 0, messages: [], oldestSeq: 1 };
    const hi = (beforeSeq && beforeSeq > 1) ? Math.min(total, beforeSeq - 1) : total;
    if (hi < 1) return { total, messages: [], oldestSeq: 1 };
    const lo = Math.max(1, hi - limit + 1);
    const range = `${lo}:${hi}`;
    const f = await imapCmd(conn, conn._tag(),
      `FETCH ${range} (UID FLAGS INTERNALDATE RFC822.SIZE BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE)])`);
    const messages = parseFetchList(f.resp);
    messages.sort((a, b) => b.seq - a.seq);   // новые сверху
    return { total, messages, oldestSeq: lo };
  } finally {
    try { await imapCmd(conn, conn._tag(), "LOGOUT"); } catch {}
    await closeConn(conn);
  }
}

// Разбор ответа FETCH со списком (заголовки в литералах).
function parseFetchList(resp) {
  const out = [];
  // Каждое сообщение: "* <seq> FETCH (....)" возможно с литералом заголовков.
  const re = /\* (\d+) FETCH \(([\s\S]*?)\{(\d+)\}\r\n/g;
  let m;
  while ((m = re.exec(resp)) !== null) {
    const seq = parseInt(m[1], 10);
    const attrs = m[2];
    const litLen = parseInt(m[3], 10);
    const litStart = re.lastIndex;
    const headerRaw = resp.slice(litStart, litStart + litLen);
    re.lastIndex = litStart + litLen;
    const uidM = attrs.match(/UID (\d+)/);
    const sizeM = attrs.match(/RFC822\.SIZE (\d+)/);
    const flagsM = attrs.match(/FLAGS \(([^)]*)\)/);
    const dateM = attrs.match(/INTERNALDATE "([^"]+)"/);
    const headers = parseHeaders(headerRaw);
    out.push({
      seq,
      uid: uidM ? parseInt(uidM[1], 10) : null,
      size: sizeM ? parseInt(sizeM[1], 10) : null,
      seen: flagsM ? /\\Seen/.test(flagsM[1]) : false,
      from: decodeWords(headers["from"] || ""),
      subject: decodeWords(headers["subject"] || "(без темы)"),
      date: headers["date"] || (dateM ? dateM[1] : ""),
    });
  }
  return out;
}

// BODYSTRUCTURE describes the MIME tree without transferring attachment bodies.
// Parsing literals by byte length is necessary for names containing spaces or parentheses.
function parseImapValue(input, offset) {
  let pos = offset;
  function value(depth = 0) {
    if (depth > 40) throw new Error("Слишком сложная структура письма");
    while (/\s/.test(input[pos] || "") && pos < input.length) pos++;
    if (input[pos] === "(") {
      pos++;
      const list = [];
      while (pos < input.length) {
        while (/\s/.test(input[pos] || "") && pos < input.length) pos++;
        if (input[pos] === ")") { pos++; return list; }
        list.push(value(depth + 1));
      }
      throw new Error("Неполная структура письма");
    }
    if (input[pos] === '"') {
      pos++;
      let text = "";
      while (pos < input.length) {
        const char = input[pos++];
        if (char === '"') return text;
        text += char === "\\" ? input[pos++] || "" : char;
      }
      throw new Error("Неполная строка IMAP");
    }
    if (input[pos] === "{") {
      const match = /^\{(\d+)\+?\}\r\n/.exec(input.slice(pos));
      if (!match) throw new Error("Некорректный литерал IMAP");
      pos += match[0].length;
      const end = pos + Number(match[1]);
      if (end > input.length) throw new Error("Неполный литерал IMAP");
      const text = input.slice(pos, end);
      pos = end;
      return text;
    }
    const atom = /^[^\s()]+/.exec(input.slice(pos));
    if (!atom) throw new Error("Некорректная структура письма");
    pos += atom[0].length;
    if (atom[0].toUpperCase() === "NIL") return null;
    return /^\d+$/.test(atom[0]) ? Number(atom[0]) : atom[0];
  }
  return value();
}

function imapParams(list) {
  const result = {};
  if (Array.isArray(list)) for (let i = 0; i + 1 < list.length; i += 2) {
    result[String(list[i]).toLowerCase()] = String(list[i+1] || "");
  }
  return result;
}

function mimeParts(structure, path = "", parts = [], depth = 0) {
  if (!Array.isArray(structure) || !structure.length || depth > 12) return parts;
  if (Array.isArray(structure[0])) {
    for (let i = 0; Array.isArray(structure[i]); i++) {
      mimeParts(structure[i], path ? `${path}.${i+1}` : String(i+1), parts, depth+1);
    }
    return parts;
  }
  const type = String(structure[0] || "application").toLowerCase();
  const subtype = String(structure[1] || "octet-stream").toLowerCase();
  const params = imapParams(structure[2]);
  const mime = `${type}/${subtype}`;
  const disposition = structure[type === "text" ? 9 : mime === "message/rfc822" ? 11 : 8];
  const dispParams = imapParams(Array.isArray(disposition) ? disposition[1] : null);
  const filename = dispParams.filename || dispParams["filename*"] || params.name || params["name*"] || "";
  const attachment = String(disposition?.[0] || "").toLowerCase() === "attachment" ||
    (Boolean(filename) && type !== "text") || mime === "message/rfc822";
  parts.push({section:path || "1",mime,charset:params.charset,encoding:String(structure[5] || "7bit").toLowerCase(),
    size:Number(structure[6]) || 0,filename:decodeWords(filename || "файл"),attachment});
  return parts;
}

async function readMessageStructure(conn, uid) {
  const result = await imapCmd(conn, conn._tag(), `UID FETCH ${uid} (BODYSTRUCTURE)`);
  if (result.status !== "OK") return null;
  const match = /\bBODYSTRUCTURE\s+(?=\()/i.exec(result.resp);
  if (!match) throw new Error("Письмо не найдено");
  try { return mimeParts(parseImapValue(result.resp, match.index + match[0].length)); }
  catch { return null; }
}

async function fetchMessageSection(conn, uid, section) {
  const result = await imapCmd(conn, conn._tag(), `UID FETCH ${uid} (BODY.PEEK[${section}])`);
  if (result.status !== "OK") throw new Error("Не удалось прочитать письмо: " + (result.text || result.status));
  const literal = /\{(\d+)\}\r\n/.exec(result.resp);
  if (literal) {
    const start = literal.index + literal[0].length;
    return result.resp.slice(start, start + Number(literal[1]));
  }
  if (/BODY\[[^\]]*\]\s+""/i.test(result.resp)) return "";
  throw new Error("Письмо не найдено");
}

async function withMailbox(acc, folder, operation) {
  for (let attempt = 0; attempt < 2; attempt++) {
    let conn;
    let streaming = false;
    try {
      conn = await imapLogin(acc);
      const sel = await imapCmd(conn, conn._tag(), `SELECT ${imapQuote(folder)}`);
      if (sel.status !== "OK") throw new Error("Не удалось открыть папку: " + (sel.text || sel.status));
      const result = await operation(conn);
      streaming = Boolean(result.stream);
      if (!streaming) { try { await imapCmd(conn, conn._tag(), "LOGOUT"); } catch {} }
      return result;
    } catch (error) {
      if (attempt || !/Соединение с IMAP прервано|Истекло время ожидания IMAP|socket|connection reset|network/i.test(String(error?.message || error))) throw error;
    } finally {
      if (conn && !streaming) await closeConn(conn);
    }
  }
}

// Read only the headers and displayable text parts. Download files separately on demand.
export async function imapFetchMessage(acc, uid, { folder = "INBOX" } = {}) {
  uid = Number(uid);
  if (!Number.isSafeInteger(uid) || uid <= 0) throw new Error("Некорректный номер письма");
  return withMailbox(acc, folder, async conn => {
    const parts = await readMessageStructure(conn, uid);
    if (!parts) {
      const message = parseMime(await fetchMessageSection(conn, uid, ""));
      try { await imapCmd(conn, conn._tag(), `UID STORE ${uid} +FLAGS (\\Seen)`); } catch {}
      return message;
    }
    const headers = await fetchMessageSection(conn, uid, "HEADER");
    const message = parseMime(headers);
    message.attachments = parts.filter(part => part.attachment).map((part,index) => ({
      index,filename:part.filename,mime:part.mime,size:part.size,
    }));
    for (const part of parts) {
      if (part.attachment || !["text/plain","text/html"].includes(part.mime)) continue;
      const body = await fetchMessageSection(conn, uid, part.section);
      const text = decodeTransfer(body, part.encoding, part.charset);
      if (part.mime === "text/html") message.html += text;
      else message.text += text;
    }
    try { await imapCmd(conn, conn._tag(), `UID STORE ${uid} +FLAGS (\\Seen)`); } catch {}
    return message;
  });
}

// Keep a single IMAP connection while the browser downloads the decoded literal.
// Only an individual socket chunk and up to three residual base64 characters are buffered.
async function streamBase64Section(conn, uid, section) {
  const tag = conn._tag();
  await sendLine(conn,`${tag} UID FETCH ${uid} (BODY.PEEK[${section}])`);
  let remaining;
  for (;;) {
    const line = await readImapLine(conn);
    const literal = /BODY\[[^\]]*\]\s+\{(\d+)\+?\}$/i.exec(line);
    if (literal) { remaining = Number(literal[1]); break; }
    if (line.startsWith(tag+" ")) throw new Error("Вложение не найдено");
  }
  let carry = "";
  let closed = false;
  const release = async (success) => {
    if (closed) return;
    closed = true;
    try {
      if (success) {
        const reply = await readImapReply(conn,tag);
        if (reply.status !== "OK") throw new Error("Загрузка вложения прервана: "+(reply.text || reply.status));
        try { await imapCmd(conn,conn._tag(),"LOGOUT"); } catch {}
      }
    } finally { await closeConn(conn); }
  };
  return new ReadableStream({
    async pull(controller) {
      try {
        while (remaining > 0) {
          const chunk = await takeLiteralChunk(conn,remaining);
          remaining -= chunk.length;
          const clean = carry + chunk.replace(/[^A-Za-z0-9+/=]/g, "");
          const length = remaining ? clean.length - clean.length%4 : clean.length;
          carry = clean.slice(length);
          if (length) {
            controller.enqueue(decodeAttachmentBytes(clean.slice(0,length),"base64"));
            return;
          }
        }
        if (carry) throw new Error("Неполное вложение");
        await release(true);
        controller.close();
      } catch (error) {
        await release(false);
        controller.error(error);
      }
    },
    async cancel() { await release(false); },
  });
}

export async function imapFetchAttachment(acc, uid, index, { folder = "INBOX" } = {}) {
  uid = Number(uid);
  index = Number(index);
  if (!Number.isSafeInteger(uid) || uid <= 0 || !Number.isSafeInteger(index) || index < 0) throw new Error("Некорректный номер вложения");
  return withMailbox(acc, folder, async conn => {
    const parts = await readMessageStructure(conn, uid);
    if (!parts) {
      const raw = await fetchMessageSection(conn, uid, "");
      const headers = parseHeaders(raw);
      const sep = raw.indexOf("\r\n\r\n");
      const attachments = [];
      collectAttachments(sep === -1 ? "" : raw.slice(sep+4),parseContentType(headers["content-type"]),headers,attachments,0);
      const attachment = attachments[index];
      if (!attachment) throw new Error("Вложение не найдено");
      return {filename:attachment.filename,mime:attachment.mime,bytes:decodeAttachmentBytes(attachment.body,attachment.encoding)};
    }
    const part = parts.filter(item => item.attachment)[index];
    if (!part) throw new Error("Вложение не найдено");
    if (part.encoding === "base64" && part.size > 512*1024) {
      const stream = await streamBase64Section(conn,uid,part.section);
      return {filename:part.filename,mime:part.mime,stream};
    }
    const body = await fetchMessageSection(conn, uid, part.section);
    return {filename:part.filename,mime:part.mime,bytes:decodeAttachmentBytes(body,part.encoding)};
  });
}

// Обход MIME-дерева ТОЧНО как walkPart — собираем сырые тела вложений (порядок = индекс).
function collectAttachments(body, ct, headers, out, depth) {
  if (depth > 12) return;
  if (ct.type.startsWith("multipart/")) {
    const boundary = ct.params.boundary;
    if (!boundary) return;
    for (const p of splitMultipart(body, boundary)) {
      const ph = parseHeaders(p);
      const pct = parseContentType(ph["content-type"]);
      const sep = p.indexOf("\r\n\r\n");
      const pbody = sep === -1 ? "" : p.slice(sep + 4);
      collectAttachments(pbody, pct, ph, out, depth + 1);
    }
    return;
  }
  const disp = (headers["content-disposition"] || "").toLowerCase();
  const filename = (headers["content-disposition"] || "").match(/filename\*?=("?)([^";]+)\1/i);
  const isAttach = disp.startsWith("attachment") || (filename && ct.type.indexOf("text/") !== 0);
  if (isAttach) {
    out.push({
      filename: decodeWords(filename ? filename[2] : (ct.params.name || "file")),
      mime: ct.type || "application/octet-stream",
      encoding: (headers["content-transfer-encoding"] || "").toLowerCase().trim(),
      body,
    });
  }
}

// Декодирование тела вложения в байты (base64 / quoted-printable / прочее).
function decodeAttachmentBytes(body, encoding) {
  const enc = (encoding || "").toLowerCase();
  if (enc === "base64") {
    const clean = body.replace(/[^A-Za-z0-9+/=]/g, "");
    if (typeof Uint8Array.fromBase64 === "function") return Uint8Array.fromBase64(clean);
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i) & 0xff;
    return out;
  }
  if (enc === "quoted-printable") {
    const s = body.replace(/=\r\n/g, "").replace(/=([0-9A-Fa-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
    return out;
  }
  // 7bit / 8bit / binary / none — трактуем как байты latin1.
  const out = new Uint8Array(body.length);
  for (let i = 0; i < body.length; i++) out[i] = body.charCodeAt(i) & 0xff;
  return out;
}

// ════════════════════════ MIME ════════════════════════
function parseHeaders(raw) {
  const headers = {};
  const split = raw.indexOf("\r\n\r\n");
  const headPart = split === -1 ? raw : raw.slice(0, split);
  const lines = headPart.split(/\r\n/);
  let cur = null;
  for (const ln of lines) {
    if (/^[ \t]/.test(ln) && cur) { headers[cur] += " " + ln.trim(); continue; }
    const idx = ln.indexOf(":");
    if (idx === -1) continue;
    cur = ln.slice(0, idx).toLowerCase().trim();
    headers[cur] = ln.slice(idx + 1).trim();
  }
  return headers;
}
function parseContentType(v) {
  const out = { type: "text/plain", params: {} };
  if (!v) return out;
  const parts = v.split(";");
  out.type = parts[0].trim().toLowerCase();
  for (let i = 1; i < parts.length; i++) {
    const p = parts[i].trim();
    const eq = p.indexOf("=");
    if (eq === -1) continue;
    let val = p.slice(eq + 1).trim().replace(/^"|"$/g, "");
    out.params[p.slice(0, eq).trim().toLowerCase()] = val;
  }
  return out;
}
function decodeTransfer(body, encoding, charset) {
  encoding = (encoding || "7bit").toLowerCase();
  let bytes;
  if (encoding === "base64") {
    const clean = body.replace(/[^A-Za-z0-9+/=]/g, "");
    bytes = base64ToBytes(clean);
  } else if (encoding === "quoted-printable") {
    bytes = qpToBytes(body);
  } else {
    bytes = latin1ToBytes(body);
  }
  return decodeCharset(bytes, charset);
}
function base64ToBytes(b64) {
  try {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch { return new Uint8Array(0); }
}
function qpToBytes(s) {
  s = s.replace(/=\r\n/g, "");                 // soft line breaks
  const out = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "=" && i + 2 < s.length && /[0-9A-Fa-f]{2}/.test(s.slice(i + 1, i + 3))) {
      out.push(parseInt(s.slice(i + 1, i + 3), 16)); i += 2;
    } else out.push(s.charCodeAt(i) & 0xff);
  }
  return new Uint8Array(out);
}
function decodeCharset(bytes, charset) {
  charset = (charset || "utf-8").toLowerCase();
  try { return new TextDecoder(charset).decode(bytes); }
  catch { try { return new TextDecoder("utf-8").decode(bytes); } catch { return bytesToLatin1(bytes); } }
}
// Декодирование encoded-word в заголовках: =?charset?B/Q?text?=
function decodeWords(s) {
  if (!s) return "";
  return s.replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, (mm, cs, enc2, txt) => {
    try {
      let bytes;
      if (enc2.toUpperCase() === "B") bytes = base64ToBytes(txt.replace(/[^A-Za-z0-9+/=]/g, ""));
      else bytes = qpToBytes(txt.replace(/_/g, " "));
      return decodeCharset(bytes, cs);
    } catch { return txt; }
  }).replace(/\?=\s+=\?/g, "");   // склейка соседних encoded-word
}

// Разбор MIME-сообщения → {from,to,subject,date,html,text,attachments[]}
function parseMime(raw) {
  const headers = parseHeaders(raw);
  const ct = parseContentType(headers["content-type"]);
  const result = {
    from: decodeWords(headers["from"] || ""),
    to: decodeWords(headers["to"] || ""),
    cc: decodeWords(headers["cc"] || ""),
    subject: decodeWords(headers["subject"] || "(без темы)"),
    date: headers["date"] || "",
    messageId: headers["message-id"] || "",
    html: "", text: "", attachments: [],
  };
  const sepIdx = raw.indexOf("\r\n\r\n");
  const body = sepIdx === -1 ? "" : raw.slice(sepIdx + 4);
  walkPart(body, ct, headers, result);
  return result;
}
function walkPart(body, ct, headers, result, depth = 0) {
  if (depth > 12) return;
  if (ct.type.startsWith("multipart/")) {
    const boundary = ct.params.boundary;
    if (!boundary) return;
    const parts = splitMultipart(body, boundary);
    // alternative: предпочесть html; иначе пройти все
    for (const p of parts) {
      const ph = parseHeaders(p);
      const pct = parseContentType(ph["content-type"]);
      const sep = p.indexOf("\r\n\r\n");
      const pbody = sep === -1 ? "" : p.slice(sep + 4);
      walkPart(pbody, pct, ph, result, depth + 1);
    }
    return;
  }
  const disp = (headers["content-disposition"] || "").toLowerCase();
  const filename = (headers["content-disposition"] || "").match(/filename\*?=("?)([^";]+)\1/i);
  const isAttach = disp.startsWith("attachment") || (filename && ct.type.indexOf("text/") !== 0);
  if (isAttach) {
    result.attachments.push({
      index: result.attachments.length,   // порядок обхода = индекс для скачивания
      filename: decodeWords(filename ? filename[2] : (ct.params.name || "файл")),
      mime: ct.type,
      size: body.replace(/\s/g, "").length,
    });
    return;
  }
  const text = decodeTransfer(body, headers["content-transfer-encoding"], ct.params.charset);
  if (ct.type === "text/html") result.html += text;
  else if (ct.type === "text/plain") result.text += text;
}
function splitMultipart(body, boundary) {
  const out = [];
  const marker = "--" + boundary;
  const parts = body.split(marker);
  for (let i = 1; i < parts.length; i++) {
    let p = parts[i];
    if (p.startsWith("--")) break;          // финальная граница
    if (p.startsWith("\r\n")) p = p.slice(2);
    if (p.endsWith("\r\n")) p = p.slice(0, -2);
    out.push(p);
  }
  return out;
}

// ════════════════════════ SMTP ════════════════════════
async function smtpRead(conn) {
  // читаем многострочный ответ, пока строка вида "250 ..." (без дефиса)
  let endIdx = -1;
  while (true) {
    const lines = conn.buf.split(CRLF);
    let complete = null;
    for (const ln of lines) {
      if (/^\d{3} /.test(ln)) { complete = ln; break; }
    }
    if (complete !== null) { endIdx = 1; break; }
    if (!(await readMore(conn))) break;
  }
  const resp = conn.buf;
  conn.buf = "";
  const codeM = resp.match(/(\d{3}) [^\r\n]*\r\n?$/m) || resp.match(/(\d{3}) /);
  return { code: codeM ? parseInt(codeM[1], 10) : 0, resp };
}
async function smtpExpect(conn, okCodes) {
  const r = await smtpRead(conn);
  if (!okCodes.includes(r.code)) throw new Error(`SMTP ${r.code}: ${(r.resp || "").trim().slice(0, 200)}`);
  return r;
}

export async function smtpSend(acc, { to, cc, subject, text, html, inReplyTo, fromName, attachments } = {}) {
  const recipients = []
    .concat(splitAddrs(to))
    .concat(splitAddrs(cc));
  if (!recipients.length) throw new Error("нет получателей");
  const conn = await openTls(acc.smtp_host || "smtp.yandex.ru", acc.smtp_port || 465);
  try {
    await smtpExpect(conn, [220]);
    await sendLine(conn, "EHLO crm");
    await smtpExpect(conn, [250]);
    await sendLine(conn, "AUTH LOGIN");
    await smtpExpect(conn, [334]);
    await sendLine(conn, btoa(acc.login || acc.email));
    await smtpExpect(conn, [334]);
    await sendLine(conn, btoa(acc.password || ""));
    await smtpExpect(conn, [235]);
    await sendLine(conn, `MAIL FROM:<${acc.email}>`);
    await smtpExpect(conn, [250]);
    for (const rcpt of recipients) {
      await sendLine(conn, `RCPT TO:<${rcpt}>`);
      await smtpExpect(conn, [250, 251]);
    }
    await sendLine(conn, "DATA");
    await smtpExpect(conn, [354]);
    const msg = buildMessage(acc, { to, cc, subject, text, html, inReplyTo, fromName, attachments });
    await sendRaw(conn, msg + CRLF + "." + CRLF);
    await smtpExpect(conn, [250]);
    await sendLine(conn, "QUIT");
    return { ok: true };
  } finally {
    await closeConn(conn);
  }
}

// Кол-во непрочитанных (для бейджа/уведомлений). STATUS — дёшево, без SELECT.
export async function imapUnreadCount(acc, folder = "INBOX") {
  const conn = await imapLogin(acc);
  try {
    const r = await imapCmd(conn, conn._tag(), `STATUS ${imapQuote(folder)} (UNSEEN MESSAGES)`);
    const u = r.resp.match(/UNSEEN (\d+)/);
    const t = r.resp.match(/MESSAGES (\d+)/);
    return { unseen: u ? parseInt(u[1], 10) : 0, total: t ? parseInt(t[1], 10) : 0 };
  } finally {
    try { await imapCmd(conn, conn._tag(), "LOGOUT"); } catch {}
    await closeConn(conn);
  }
}
function splitAddrs(v) {
  if (!v) return [];
  return String(v).split(/[,;]/).map(s => {
    const m = s.match(/<([^>]+)>/);
    return (m ? m[1] : s).trim();
  }).filter(Boolean);
}
function encodeHeaderWord(s) {
  if (/^[\x00-\x7F]*$/.test(s)) return s;     // ascii — как есть
  return "=?UTF-8?B?" + btoa(unescape(encodeURIComponent(s))) + "?=";
}
function buildMessage(acc, { to, cc, subject, text, html, inReplyTo, fromName, attachments }) {
  const date = new Date().toUTCString();
  const msgId = `<${Date.now()}.${Math.random().toString(36).slice(2)}@${(acc.email || "crm").split("@")[1] || "crm"}>`;
  const fromHeader = fromName ? `${encodeHeaderWord(fromName)} <${acc.email}>` : acc.email;
  const headers = [
    `From: ${fromHeader}`,
    `To: ${to || ""}`,
    cc ? `Cc: ${cc}` : null,
    `Subject: ${encodeHeaderWord(subject || "")}`,
    `Date: ${date}`,
    `Message-ID: ${msgId}`,
    inReplyTo ? `In-Reply-To: ${inReplyTo}` : null,
    inReplyTo ? `References: ${inReplyTo}` : null,
    "MIME-Version: 1.0",
  ].filter(Boolean);

  // Тело (text или multipart/alternative с html)
  function buildBody() {
    if (html) {
      const b = "b_" + Math.random().toString(36).slice(2);
      const plain = text || html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      return {
        ctype: `multipart/alternative; boundary="${b}"`,
        content:
          `--${b}${CRLF}Content-Type: text/plain; charset=UTF-8${CRLF}Content-Transfer-Encoding: base64${CRLF}${CRLF}` +
          chunk76(btoa(unescape(encodeURIComponent(plain)))) + CRLF +
          `--${b}${CRLF}Content-Type: text/html; charset=UTF-8${CRLF}Content-Transfer-Encoding: base64${CRLF}${CRLF}` +
          chunk76(btoa(unescape(encodeURIComponent(html)))) + CRLF +
          `--${b}--`,
      };
    }
    return { ctype: "text/plain; charset=UTF-8", content: chunk76(btoa(unescape(encodeURIComponent(text || "")))), enc: "base64" };
  }

  const atts = Array.isArray(attachments) ? attachments.filter(a => a && a.b64 && a.filename) : [];
  let bodyPart;
  if (atts.length) {
    // multipart/mixed: тело + вложения
    const mb = "mix_" + Math.random().toString(36).slice(2);
    headers.push(`Content-Type: multipart/mixed; boundary="${mb}"`);
    const body = buildBody();
    let out = `--${mb}${CRLF}Content-Type: ${body.ctype}${CRLF}${body.enc ? `Content-Transfer-Encoding: ${body.enc}${CRLF}` : ""}${CRLF}${body.content}${CRLF}`;
    for (const a of atts) {
      const mime = a.mime || "application/octet-stream";
      const fn = encodeHeaderWord(a.filename);
      out += `--${mb}${CRLF}Content-Type: ${mime}; name="${fn}"${CRLF}` +
        `Content-Transfer-Encoding: base64${CRLF}Content-Disposition: attachment; filename="${fn}"${CRLF}${CRLF}` +
        chunk76(String(a.b64).replace(/[^A-Za-z0-9+/=]/g, "")) + CRLF;
    }
    out += `--${mb}--`;
    bodyPart = out;
  } else {
    const body = buildBody();
    headers.push(`Content-Type: ${body.ctype}`);
    if (body.enc) headers.push(`Content-Transfer-Encoding: ${body.enc}`);
    bodyPart = body.content;
  }
  // dot-stuffing: строки, начинающиеся с точки, экранируем
  const message = headers.join(CRLF) + CRLF + CRLF + bodyPart;
  return message.split(CRLF).map(l => (l.startsWith(".") ? "." + l : l)).join(CRLF);
}
function chunk76(s) { return (s.match(/.{1,76}/g) || []).join(CRLF); }

// Проверка подключения (для кнопки «Проверить» в админке): IMAP login + SELECT.
export async function mailTestConnection(acc) {
  const conn = await imapLogin(acc);
  try {
    const sel = await imapCmd(conn, conn._tag(), `SELECT "INBOX"`);
    if (sel.status !== "OK") throw new Error("SELECT INBOX: " + sel.text);
    const exM = sel.resp.match(/\* (\d+) EXISTS/);
    return { ok: true, total: exM ? parseInt(exM[1], 10) : 0 };
  } finally {
    try { await imapCmd(conn, conn._tag(), "LOGOUT"); } catch {}
    await closeConn(conn);
  }
}
