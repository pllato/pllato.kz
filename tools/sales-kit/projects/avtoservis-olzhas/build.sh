#!/bin/sh
# Склеивает демо «Вольт Сервис» (для Олжаса, автосервис): app/avtoservis-olzhas.html + .js. Запуск из корня репозитория.
D=tools/sales-kit/projects/avtoservis-olzhas
python3 - <<'PY'
D='tools/sales-kit/projects/avtoservis-olzhas'
s=open(D+'/shell.html',encoding='utf-8').read()
def logo(n):
    return ('<svg width="%d" height="%d" viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="92" fill="#f2b705"/>'
            '<path d="M57 14L28 56h19l-6 30 31-44H53z" fill="#17191c"/><circle cx="80" cy="80" r="6" fill="#17191c"/><circle cx="20" cy="20" r="6" fill="#17191c"/></svg>')%(n,n)
s=s.replace('LOGO46',logo(46)).replace('LOGO30',logo(30))
open('app/avtoservis-olzhas.html','w',encoding='utf-8').write(s)
PY
cat $D/p1.js $D/p2.js $D/p3.js $D/p4.js > app/avtoservis-olzhas.js
