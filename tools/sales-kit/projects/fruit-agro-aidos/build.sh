#!/bin/sh
# Склеивает демо «Бақша Опт» (для Айдоса / Айжан): app/fruit-agro-aidos.html + .js. Запуск из корня репозитория.
D=tools/sales-kit/projects/fruit-agro-aidos
cp $D/shell.html app/fruit-agro-aidos.html
cat $D/p1.js $D/p2.js $D/p3.js $D/p4.js $D/p5.js $D/p6.js $D/p6s.js $D/p7.js > app/fruit-agro-aidos.js
