#!/bin/sh
# Склеивает демо DALEX Real Estate (для Дильшата): app/dalex-nedvizhimost.html + .js. Запуск из корня репозитория.
D=tools/sales-kit/projects/dalex-nedvizhimost
cp $D/shell.html app/dalex-nedvizhimost.html
cat $D/p1.js $D/p2.js $D/p3.js $D/p4.js $D/p5.js > app/dalex-nedvizhimost.js
