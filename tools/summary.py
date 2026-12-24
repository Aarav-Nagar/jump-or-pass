import json,pandas as pd,sys
d=pd.concat([pd.read_json(f'data/raw/spots-{k}.json') for k in ('HJM','HJW','PVM','PVW')],ignore_index=True)
def say(r):
    a,b=r.ap-r.aj,r.bp-r.bj
    return 'pass' if a>0 and b>0 else 'jump' if a<0 and b<0 else 'split'
d['say']=d.apply(say,axis=1); print(len(d),d.passed.sum())
g=['ev','m','passed']; print(d.groupby(g).agg(n=('later','size'),real=('later','mean'),aj=('aj','mean'),ap=('ap','mean'),bj=('bj','mean'),bp=('bp','mean')).round(3))
print(pd.crosstab([d.ev,d.m],d.say,normalize='index').round(2)); print('mark: pass better by both',(d.mk==2).mean(),'split',(d.mk==0).mean())
f=d[d.f]; u=f[(f.here>=f.now)&(f.next<f.now)]
print('finals',len(f),'passes',f.passed.sum(),'| bar here cannot help, next can:',len(u),'passed',u.passed.mean()); print(pd.crosstab([u.m],u.say)); 
p=f[f.passed]; print('passes where this bar could not help',((p.here>=p.now)).mean(),len(p)); print('missed chance: jumped while pass better',((u.say=='pass')&~u.passed).sum(),'of',(u.say=='pass').sum(), 'gain',(u.ap-u.aj)[(u.say=='pass')].mean())
d['cm']=(d.step*100).round().clip(upper=30); print(pd.crosstab([d.ev,d.m,pd.cut(d.cm,[0,1.5,2.5,3.5,5.5,10.5,30])],d.say).to_string())
d.to_pickle('data/raw/spots.pkl')
