#!/bin/sh
# Склеивает p1–p5 в app/estetika-diana.js. Запуск из корня репозитория.
D=tools/sales-kit/projects/estetika-diana
cat $D/p1.js $D/p2.js $D/p3.js $D/p4.js $D/p5.js > app/estetika-diana.js
