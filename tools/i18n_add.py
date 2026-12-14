import json,sys
path='/home/claude/battletechworldfangame/src/data/i18n.json'
d=json.load(open(path,encoding='utf-8'))
new=json.load(sys.stdin)
for e in new:
    es,en,de=e
    if '{1}' in es:
        if not any(p[0]==es for p in d['p']): d['p'].append([es,en,de])
    else: d['s'][es]=[en,de]
json.dump(d,open(path,'w',encoding='utf-8'),ensure_ascii=False)
print(len(d['s']),len(d['p']))
