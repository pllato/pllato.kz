import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source = readFileSync(new URL('./mail.js',import.meta.url),'utf8')
  .replace('import { connect } from "cloudflare:sockets";','').replace(/^export /gm,'');
const header = 'From: Test <test@example.org>\r\nSubject: Large message\r\nContent-Type: multipart/mixed; boundary="x"\r\n\r\n';
const structure = '(( ("TEXT" "PLAIN" ("CHARSET" "UTF-8") NIL NIL "7BIT" 5 1 NIL NIL)("TEXT" "HTML" ("CHARSET" "UTF-8") NIL NIL "7BIT" 12 1 NIL NIL) "ALTERNATIVE" ("BOUNDARY" "y") NIL)("APPLICATION" "PDF" ("NAME" "large.pdf") NIL NIL "BASE64" 14000000 NIL ("ATTACHMENT" ("FILENAME" "large.pdf"))) "MIXED" ("BOUNDARY" "x") NIL)';

function mockServer({disconnect = false} = {}) {
  const commands = [];
  let sessions = 0;
  const connect = () => {
    const session = ++sessions;
    let controller;
    let ended = false;
    const close = () => { if(!ended){ended=true;controller.close();} };
    const send = value => { controller.enqueue(Uint8Array.from(Buffer.from(value,'latin1'))); };
    const readable = new ReadableStream({start(c){controller=c;send('* OK Ready\r\n');},cancel(){ended=true;}});
    const writable = new WritableStream({write(bytes){
      const line=Buffer.from(bytes).toString('ascii').trim();
      const [tag,...args]=line.split(' '); const command=args.join(' ');
      commands.push(command.split(' ')[0]==='LOGIN'?'LOGIN':command);
      if(disconnect&&session===1&&command.startsWith('SELECT')){close();return;}
      if(command.includes('BODYSTRUCTURE'))send(`* 1 FETCH (UID 42 BODYSTRUCTURE ${structure})\r\n`);
      else if(command.includes('BODY.PEEK[')){
        const section=command.match(/BODY\.PEEK\[([^\]]*)\]/)[1];
        const body={'HEADER':header,'1.1':'Hello','1.2':'<b>Hello</b>','2':'U E\r\nRG'}[section];
        assert.notEqual(body,undefined,`Unexpected section ${section}`);
        send(`* 1 FETCH (UID 42 BODY[${section}] {${body.length}}\r\n`);
        send(body.slice(0,2));send(body.slice(2,5));send(body.slice(5));send(')\r\n');
      }
      send(`${tag} OK completed\r\n`);
    }});
    return {opened:Promise.resolve(),readable,writable,close};
  };
  const mail = new Function('connect',source+'\nreturn {imapFetchMessage,imapFetchAttachment};')(connect);
  return {mail,commands,get sessions(){return sessions;}};
}

test('opens a large email by fetching only headers and displayable MIME parts; retries a broken SELECT',async()=>{
  const server=mockServer({disconnect:true});
  const result=await server.mail.imapFetchMessage({email:'test@example.org',password:'placeholder'},42);
  assert.equal(server.sessions,2);
  assert.equal(result.subject,'Large message');
  assert.equal(result.text,'Hello'); assert.equal(result.html,'<b>Hello</b>');
  assert.deepEqual(result.attachments,[{index:0,filename:'large.pdf',mime:'application/pdf',size:14000000}]);
  assert.ok(!server.commands.some(c=>c.includes('BODY.PEEK[2]')||c.includes('BODY.PEEK[]')));
  assert.ok(server.commands.some(c=>c.includes('UID STORE 42')));
});

test('download fetches only the requested attachment and preserves binary content',async()=>{
  const server=mockServer();
  const result=await server.mail.imapFetchAttachment({email:'test@example.org'},42,0);
  assert.equal(result.filename,'large.pdf');
  assert.ok(result.stream instanceof ReadableStream);
  const binary=await new Response(result.stream).arrayBuffer();
  assert.equal(Buffer.from(binary).toString(),'PDF');
  assert.ok(server.commands.some(c=>c.includes('BODY.PEEK[2]')));
  assert.ok(!server.commands.some(c=>c.includes('BODY.PEEK[]')||c.includes('BODY.PEEK[1.1]')));
});
