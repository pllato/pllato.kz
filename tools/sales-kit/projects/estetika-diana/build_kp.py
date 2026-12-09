# Собирает app/kp-estetika-diana.html: стили (палитра Люмеры) + листы kp_body.html. Запуск из корня репозитория.
import pathlib
P=pathlib.Path('tools/sales-kit/projects/estetika-diana')
css=(P/'kp_style.css').read_text()
body=(P/'kp_body.html').read_text()
head='''<!doctype html>
<html lang="ru"><head>
<script src="/app/gate.js"></script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>КП · Диана · дистрибуция медэстетики: врачи, встречи, WhatsApp, склад и 1С · Pllato</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='%2314403e'/><text x='50' y='68' font-size='56' text-anchor='middle' fill='%23e9b8a4' font-family='sans-serif' font-weight='800'>P</text></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@500;600;700&family=Onest:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet">
'''
pathlib.Path('app/kp-estetika-diana.html').write_text(head+css+'\n</head><body>\n'+body+'\n</body></html>\n')
print('ok')
