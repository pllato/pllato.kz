#!/bin/sh
# Склеивает части в app/zabory-gulzhanat.js. Запуск из корня репозитория.
D=tools/sales-kit/projects/zabory-gulzhanat
cat $D/p1.js $D/p1s.js $D/p2.js $D/p3.js $D/p4.js > app/zabory-gulzhanat.js
