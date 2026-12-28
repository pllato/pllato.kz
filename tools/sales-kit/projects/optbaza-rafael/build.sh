#!/bin/sh
# Склеивает демо «Береке Опт» (для Рафаэля Нарзиева): app/optbaza-rafael.html + .js. Запуск из корня репозитория.
D=tools/sales-kit/projects/optbaza-rafael
python3 - <<'PY'
D='tools/sales-kit/projects/optbaza-rafael'
s=open(D+'/shell.html',encoding='utf-8').read()
def logo(n):
    return ('<svg width="%d" height="%d" viewBox="0 0 100 100" aria-hidden="true"><path d="M14 38l36-18 36 18v44H14z" fill="#d9c39a"/>'
            '<path d="M14 38l36 18 36-18M50 56v26" stroke="#1f2a2e" stroke-width="5" fill="none"/><path d="M30 46l36-18" stroke="#a98950" stroke-width="4"/>'
            '<circle cx="76" cy="24" r="13" fill="#e5702a"/><path d="M76 11c3 4 3 8 0 13" stroke="#4f7f3a" stroke-width="4" fill="none" stroke-linecap="round"/></svg>')%(n,n)
s=s.replace('LOGO46',logo(46)).replace('LOGO30',logo(30))
open('app/optbaza-rafael.html','w',encoding='utf-8').write(s)
PY
cat $D/p1.js $D/p2.js $D/p3.js $D/p4.js > app/optbaza-rafael.js
