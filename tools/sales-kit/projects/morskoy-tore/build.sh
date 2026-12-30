#!/bin/sh
# Склеивает демо «Ақ Жағалау» (для Торе Курбана, группа морских компаний): app/morskoy-tore.html + .js. Запуск из корня репозитория.
D=tools/sales-kit/projects/morskoy-tore
python3 - <<'PY'
D='tools/sales-kit/projects/morskoy-tore'
s=open(D+'/shell.html',encoding='utf-8').read()
def logo(n,bg='#f2efe6',fg='#0f2539'):
    return ('<svg width="%d" height="%d" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="%s" stroke-width="5"/>'
            '<circle cx="50" cy="50" r="33" fill="none" stroke="%s" stroke-width="1.5" stroke-dasharray="3 4"/>'
            '<path d="M50 8v84M8 50h84" stroke="%s" stroke-width="2"/><path d="M50 18l9 32-9 32-9-32z" fill="#e2632f"/><path d="M50 18l9 32H41z" fill="%s"/></svg>')%(n,n,bg,bg,bg,bg)
s=s.replace('LOGO46',logo(46)).replace('LOGO30',logo(30))
open('app/morskoy-tore.html','w',encoding='utf-8').write(s)
PY
cat $D/p1.js $D/p2.js $D/p3.js $D/p4.js > app/morskoy-tore.js
node -e "new Function(require('fs').readFileSync('app/morskoy-tore.js','utf8'))" && echo build ok
