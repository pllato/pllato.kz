#!/bin/sh
# Склеивает p1–p4 в app/gaz-zhaisan.js. Запуск из корня репозитория.
D=tools/sales-kit/projects/gaz-zhaisan
cat $D/p1.js $D/p2.js $D/p3.js $D/p4.js > app/gaz-zhaisan.js
