#!/bin/sh
# Склеивает p1–p3 в app/sklad-ardak.js. Запуск из корня репозитория.
cat tools/sales-kit/projects/sklad-ardak/p1.js tools/sales-kit/projects/sklad-ardak/p2.js tools/sales-kit/projects/sklad-ardak/p3.js > app/sklad-ardak.js
