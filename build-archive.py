from pathlib import Path
import shutil,re,json
root=Path(__file__).resolve().parent;out=root/'public';out.mkdir(exist_ok=True)
shutil.copytree(root/'assets',out/'assets',dirs_exist_ok=True)
shutil.copytree(root/'archive',out/'archive',dirs_exist_ok=True)
text=(root/'index.php').read_text();text=text[text.index('<!DOCTYPE html>'):]
colors=['239,117,117','236,160,93','174,139,214','111,175,219','238,210,88','123,189,142','201,152,185','172,177,180']
text=re.sub(r'<style type="text/css">.*?</style>','<style>'+''.join(f'.cv-color-{i}{{background-color:rgb({c})}}' for i,c in enumerate(colors))+'</style>',text,flags=re.S)
text=re.sub(r'<ul id="colors">.*?</ul>','<ul id="colors">'+''.join(f'<li class="color cv-color-{i}{" selected" if i==4 else ""}" data-id="{i}"></li>' for i in range(len(colors)))+'</ul>',text,flags=re.S)
text=text[:text.index('<script>\n$(function(){')]+ '<script src="/archive/demo.js"></script>\n</body></html>'
text=text.replace('//ajax.googleapis.com/ajax/libs/jquery/1.8.3/jquery.min.js','/archive/jquery-1.8.3.min.js')
text=text.replace('http://fonts.googleapis.com','https://fonts.googleapis.com')
text=text.replace('<title>coderview</title>','<title>coderview</title><meta name="robots" content="noindex, nofollow"><link rel="stylesheet" href="/archive/demo.css">')
text=text.replace('<body>','<body><div id="archive-notice">Browser-only demo · Original database unavailable · Select code and type to add a note. <span id="save-status" role="status"></span><button id="clear-demo" type="button">Clear local data</button></div>')
assert '<?' not in text
(out/'index.html').write_text(text)
(out/'robots.txt').write_text('User-agent: *\nDisallow: /\n')
print('Built original Coderview UI with local demo adapter')
