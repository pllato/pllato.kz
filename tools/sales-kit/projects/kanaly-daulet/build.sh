#!/bin/sh
# Склеивает p1–p3 в app/kanaly-daulet.js. Запуск из корня репозитория.
cat tools/sales-kit/projects/kanaly-daulet/p1.js tools/sales-kit/projects/kanaly-daulet/p2.js tools/sales-kit/projects/kanaly-daulet/p3.js > app/kanaly-daulet.js
