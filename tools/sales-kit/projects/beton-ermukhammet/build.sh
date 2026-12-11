#!/bin/sh
# Склеивает p1–p4 в app/beton-ermukhammet.js. Запуск из корня репозитория.
D=tools/sales-kit/projects/beton-ermukhammet
cat $D/p1.js $D/p2.js $D/p3.js $D/p4.js > app/beton-ermukhammet.js
