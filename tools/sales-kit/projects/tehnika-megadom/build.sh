#!/bin/sh
# Склеивает демо «Жайлы Үй» (для Алмата Ганиева, «Мегадом»): app/tehnika-megadom.html + .js. Запуск из корня репозитория.
D=tools/sales-kit/projects/tehnika-megadom
python3 - <<'PY'
D='tools/sales-kit/projects/tehnika-megadom'
s=open(D+'/shell.html',encoding='utf-8').read()
def logo(n):
    return ('<svg width="%d" height="%d" viewBox="0 0 100 100" aria-hidden="true"><rect x="22" y="10" width="56" height="80" rx="6" fill="#e9edf0"/>'
            '<rect x="22" y="10" width="56" height="18" rx="6" fill="#c9d1d7"/><rect x="31" y="16" width="14" height="6" fill="#121b22"/>'
            '<circle cx="50" cy="58" r="20" fill="#121b22"/><circle cx="50" cy="58" r="14" fill="none" stroke="#d23a2a" stroke-width="6"/></svg>')%(n,n)
s=s.replace('LOGO46',logo(46)).replace('LOGO30',logo(30))
open('app/tehnika-megadom.html','w',encoding='utf-8').write(s)
PY
cat $D/p1.js $D/p2.js $D/p3.js $D/p4.js > app/tehnika-megadom.js
