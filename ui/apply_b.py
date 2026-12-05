P="/home/claude/desktop/app/index.html"; s=open(P,encoding="utf-8").read()
add='html[data-theme="light"] .dtabs button.on,html[data-theme="light"] .tabs2 button.on,html[data-theme="light"] .th i:hover,html[data-theme="light"] .xp:hover{color:var(--blue)}\nhtml[data-theme="light"] .dtabs button.on,html[data-theme="light"] .tabs2 button.on{font-weight:700}\n</style>'
assert s.count("</style>")==1; s=s.replace("</style>",add,1); open(P,"w",encoding="utf-8").write(s); print("ok")
