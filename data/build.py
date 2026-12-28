"""Builds data/seed.json (brands, cars, prices) from the text catalogs.
Technical values attributed to a Wikipedia article are kept only when the article text contains them."""
import json,re,os,urllib.parse
D=os.path.dirname(os.path.abspath(__file__))
T=json.load(open("/tmp/wt.json")); W=json.load(open("/tmp/wiki.json"))
plan=json.load(open("/tmp/ci/plan.json")); st=json.load(open("/tmp/ci/state.json"))
logos=json.load(open("/tmp/lg/urls.json"))
SRC={"shahrebours":("شهر بورس — مقایسهٔ سدان‌های ایران‌خودرو","https://shahrebours.com/"),"tamir":("تعمیر خودرو — مقایسهٔ فنی تارا و دنا پلاس","https://tamir-khodro.ir/"),
"hamrah":("همراه مکانیک — مشخصات پژو ۲۰۷","https://www.hamrah-mechanic.com/mag/specifications-of-peugeot-207/"),"bama207":("باما — مشخصات فنی ۲۰۷ اتوماتیک TU5P","https://bama.ir/car-reviews/peugeot/207-specs-1167-381-automaticpanoramatu5p"),
"bamareera":("باما — مشخصات فنی ری‌را","https://bama.ir/car-reviews/reera/1.7literturbo-specs-1501-6at"),"m15gsi":("شهر بورس — موتور M15GSI","https://shahrebours.com/"),
"khodrologist":("خودرولوژیست — تیپ‌های شاهین","https://khodrologist.com/shahin-saipa-spec/"),"pedalshahin":("پدال — مشخصات رسمی شاهین اتوماتیک","https://www.pedal.ir/saipa/578583-saipa-shahin-cvt-atlas-price-specification-photos/"),
"shahinspec":("شهر بورس — مشخصات فنی شاهین","https://shahrebours.com/"),"parkdouble":("پارک دوبل — تیگو ۷ پرو مکس","https://www.parkdouble.ir/b/index/2048/fidelity-prestige-vs-fownix-tiggo7-promax"),
"betacup":("بتاکاپ — مقایسهٔ فیدلیتی و دیگنیتی","https://betacup.net/"),"artan":("آرتان موتور — مقایسهٔ لاماری و فیدلیتی","https://www.artanmotor.co/blog/lamari-vs-fidiliti/"),
"digikala":("دیجی‌کالا مگ — دیگنیتی پرایم و پرستیژ","https://www.digikala.com/mag/dignity-prime-prestige-comparison/")}
num=lambda x:int(x) if x and x!="-" else None
norm=lambda s:re.sub(r"[\s\-'\[\]]|&nbsp;","",s).lower()
cars=[];M=None;dropped=[]
for l in open(D+"/catalog.txt",encoding="utf8"):
    l=l.rstrip("\n")
    if l.startswith("M|"):
        _,k,b,fa,en,mf,ow,og,body,L,Wd,H,WB,w,pop,summ=l.split("|"); M=dict(k=k,b=b,fa=fa,en=en,mf=mf,ow=ow,og=og,body=body,dims=[num(L),num(Wd),num(H),num(WB)],w=w,pop=int(pop),summ=summ); continue
    if not l.startswith("T|"): continue
    _,sfx,trim,y0,y1,tr,gb,eng,fam,cc,hp,nm,asp,fuel,drive,src,cons=l.split("|")
    jal=M["og"]!="imported"
    art=(W.get(M["w"]) or [None])[0]; txt=T.get(art or "","")
    n=norm(txt); raw=txt.replace(",","")
    dims=M["dims"][:]; ccv,hpv,nmv=num(cc),num(hp),num(nm); famv=fam or None; engv=eng or None
    sn,su=(None,None)
    if src=="wiki" and txt:
        sn=f"Wikipedia — {art}"; su="https://en.wikipedia.org/wiki/"+urllib.parse.quote(art.replace(" ","_"))
        def keep(name,v,ok):
            if v is not None and not ok: dropped.append((M["k"]+"-"+sfx,name,v)); return None
            return v
        engv=keep("engine",engv,engv is not None and (norm(engv) in n or norm(engv.split("/")[0]) in n))
        if engv is None: famv=None
        ccv=keep("cc",ccv,ccv is not None and re.search(rf"(?<!\d){ccv}(?!\d)",raw))
        hpv=keep("hp",hpv,hpv is not None and re.search(rf"(?<!\d){hpv}\W{{0,3}}(hp|ps|bhp)",raw,re.I))
        nmv=keep("nm",nmv,nmv is not None and re.search(rf"(?<!\d){nmv}\W{{0,3}}Nm",raw,re.I))
        dims=[keep("dim",d,d is not None and re.search(rf"(?<!\d){d}(?!\d)",raw)) for d in dims]
    elif src in SRC: sn,su=SRC[src]
    core=sum(x is not None for x in(engv,ccv,hpv,nmv)); 
    if not sn: vs,cf="manual_entry_required",10
    elif src!="wiki": vs,cf="partially_verified",80 if core>=3 else 60
    elif core>=1 or sum(d is not None for d in dims)>=3: vs,cf="partially_verified",50+core*7
    else: vs,cf="pending_review",30
    key="sandero-stepway" if M["k"]=="sandero" and sfx=="stepway" else M["k"]
    imgs=[]
    lead_en=None
    if M["og"]=="assembled" and art and M["w"]!="x" and not any(t in art.lower() for t in [M["b"]]) : lead_en=art
    for f in plan.get(key,[]):
        s=st.get(f) or {}
        if s.get("url"): imgs.append(dict(url=s["url"],w=s["iw"],h=s["ih"],author=s["author"],license=s["lic"],page=s["page"],file=f,global_name=lead_en))
    cars.append(dict(slug=f"{M['k']}-{sfx}",brand_id=M["b"],model_key=M["k"],model_fa=M["fa"],model_en=M["en"],trim_name=trim,manufacturer=M["mf"],owner_group=M["ow"],origin=M["og"],calendar="jalali" if jal else "gregorian",
      production_year_from=num(y0),production_year_to=num(y1),in_production=True if y1=="-" else (False if y1 else None),body_type=M["body"],fuel_type=fuel,transmission=tr or None,gearbox=gb or None,drivetrain=drive or None,engine_code=engv,engine_family=famv,displacement_cc=ccv,power_hp=hpv,torque_nm=nmv,aspiration={"na":"natural","turbo":"turbo","electric":"electric"}.get(asp),
      consumption_l100=float(cons) if cons else None,length_mm=dims[0],width_mm=dims[1],height_mm=dims[2],wheelbase_mm=dims[3],summary=M["summ"],images=imgs,source_name=sn,source_url=su,verification_status=vs,confidence=cf,popularity=M["pop"]))
slugs={c["slug"] for c in cars}; assert len(slugs)==len(cars)
S={};prices=[]
for l in open(D+"/prices.txt",encoding="utf8"):
    p=l.rstrip("\n").split("|")
    if p[0]=="S": S[p[1]]=p[2:]
    elif p[0]=="P":
        at,ht,name,url=S[p[1]]; assert p[2] in slugs,p[2]
        prices.append(dict(slug=p[2],market=round(float(p[3])*1e6) if p[3] else None,factory=round(float(p[4])*1e6) if p[4] else None,model_year=num(p[5]),observed_at=at+":00+03:30",has_time=ht=="1",source_name=name,source_url=url))
brands=[]
for i,l in enumerate(open(D+"/brands.txt",encoding="utf8")):
    a=l.rstrip("\n").split("|"); brands.append(dict(id=a[0],name_fa=a[1],name_en=a[2],country=a[3],brand_group=a[4],parent_group=a[5] or None,logo_url=logos.get(a[6]) if a[6] else None,description=a[7] or None,sort_order=i+1,needs_review=a[0]=="lucano"))
assert {c["brand_id"] for c in cars}<={b["id"] for b in brands}, {c["brand_id"] for c in cars}-{b["id"] for b in brands}
json.dump(dict(brands=brands,cars=cars,prices=prices),open(D+"/seed.json","w"),ensure_ascii=False,indent=0)
from collections import Counter
print(len(brands),len(cars),len(prices),Counter(c["verification_status"] for c in cars),"noimg",sum(not c["images"] for c in cars)); print("dropped",dropped)
