#!/bin/sh
# Склеивает демо «Тасымал» (для Ерлана Дандесова): app/logistika-erlan.html + .js. Запуск из корня репозитория.
D=tools/sales-kit/projects/logistika-erlan
cp $D/shell.html app/logistika-erlan.html
cat $D/p1.js $D/p2.js $D/p3.js $D/p4.js $D/p5.js > app/logistika-erlan.js
