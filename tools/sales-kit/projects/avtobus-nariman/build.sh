#!/bin/sh
# Склеивает p1–p4 в app/avtobus-nariman.js. Запуск из корня репозитория.
cat tools/sales-kit/projects/avtobus-nariman/p1.js tools/sales-kit/projects/avtobus-nariman/p2.js tools/sales-kit/projects/avtobus-nariman/p3.js tools/sales-kit/projects/avtobus-nariman/p4.js > app/avtobus-nariman.js
