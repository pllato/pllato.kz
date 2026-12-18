#!/bin/sh
# Склеивает p1, p2, p3, p5, p4 в app/azs-viktor.js. Запуск из корня репозитория.
cat tools/sales-kit/projects/azs-viktor/p1.js tools/sales-kit/projects/azs-viktor/p2.js tools/sales-kit/projects/azs-viktor/p3.js tools/sales-kit/projects/azs-viktor/p5.js tools/sales-kit/projects/azs-viktor/p4.js > app/azs-viktor.js
