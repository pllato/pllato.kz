# Собирает app/kp-kanaly-daulet.html: стили (палитра Ракурса) + листы kp_body.html. Запуск из корня репозитория.
import pathlib
P=pathlib.Path('tools/sales-kit/projects/kanaly-daulet')
css=(P/'kp_style.css').read_text()
body=(P/'kp_body.html').read_text()
head='''<!doctype html>
<html lang="ru"><head>
<script src="/app/gate.js"></script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>КП · Даулет · 240 YouTube-каналов в одном окне · Pllato</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='%2316181d'/><text x='50' y='68' font-size='56' text-anchor='middle' fill='%23e2492f' font-family='sans-serif' font-weight='800'>P</text></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet">
'''
pathlib.Path('app/kp-kanaly-daulet.html').write_text(head+css+'\n</head><body>\n'+body+'\n</body></html>\n')
print('ok')
