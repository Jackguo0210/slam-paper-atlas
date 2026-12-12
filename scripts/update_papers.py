#!/usr/bin/env python3
"""Daily SLAM metadata updater: public OpenAlex works only; no paywalled downloads."""
import datetime as dt
import json, os, pathlib, re, urllib.parse, urllib.request, urllib.error, time
ROOT=pathlib.Path(__file__).resolve().parents[1]
DEST=ROOT/"data/latest.json"
QUERIES=["SLAM","visual inertial SLAM","LiDAR inertial odometry mapping","multi sensor calibration SLAM","dynamic semantic SLAM","Gaussian SLAM","mine robot localization mapping","radar SLAM","同步定位与地图构建","激光惯性 SLAM","视觉 SLAM","矿山 定位 建图"]
PAT=re.compile(r"\bslam\b|\bodometry\b|localization and mapping|simultaneous localization|同步定位|即时定位|建图|里程计|组合定位",re.I)
def classify(s):
 s=s.lower()
 if any(t in s for t in ["radar","毫米波"]):return "雷达SLAM"
 if any(t in s for t in ["gaussian","splatting","高斯"]):return "3D Gaussian"
 if any(t in s for t in ["semantic","dynamic","动态","语义"]):return "语义动态"
 if any(t in s for t in ["calibrat","fusion","multi-sensor","multisensor","融合","标定"]):return "多传感器融合"
 if any(t in s for t in ["lidar","laser","激光","点云"]):return "激光惯性" if any(t in s for t in ["inertial","imu","惯性"]) else "激光SLAM"
 if any(t in s for t in ["visual","vision","视觉","camera"]):return "视觉惯性" if any(t in s for t in ["inertial","imu","惯性"]) else "视觉SLAM"
 return "综述"
def scenes(s):
 t=s.lower();out=[]
 for n,terms in [("露天矿",["open-pit","open pit","露天矿"]),("井工矿",["underground mine","巷道","井工矿","煤矿井下"]),("雪地",["snow","winter","雪地"]),("沙漠",["desert","沙漠"]),("草地",["grassland","草地"]),("风电场",["wind farm","风电场"]),("水下",["underwater","水下"]),("无人机",["uav","aerial","无人机"])]:
  if any(x in t for x in terms):out.append(n)
 return out
def query_openalex(q,since):
 params={"search":q,"filter":"from_publication_date:"+since+",type:article","per_page":25,"sort":"publication_date:desc"}
 if os.getenv("OPENALEX_API_KEY"):params["api_key"]=os.getenv("OPENALEX_API_KEY")
 if os.getenv("OPENALEX_EMAIL"):params["mailto"]=os.getenv("OPENALEX_EMAIL")
 req=urllib.request.Request("https://api.openalex.org/works?"+urllib.parse.urlencode(params),headers={"Accept":"application/json","User-Agent":"SLAMAtlas/1.0 research literature index"})
 with urllib.request.urlopen(req,timeout=35) as r:return json.load(r).get("results",[])
def record(w):
 title=(w.get("title") or "").strip();wid=(w.get("id") or "").split("/")[-1]
 if not title or not PAT.search(title) or not wid:return None
 if re.search(r"grand slam|tennis|baseball|football",title,re.I) and not re.search(r"robot|localiz|mapping|lidar|navigation|odometr|惯性|建图",title,re.I):return None
 date=w.get("publication_date") or ""
 if not re.fullmatch(r"\d{4}-\d{2}-\d{2}",date):return None
 if date>dt.datetime.now(dt.timezone.utc).date().isoformat():return None
 loc=w.get("primary_location") or {};source=loc.get("source") or {}
 link=w.get("doi") or loc.get("landing_page_url") or w.get("id")
 if not isinstance(link,str) or not link.startswith("https://"):return None
 pdf=None
 if (w.get("open_access") or {}).get("is_oa"):
  for loc0 in [(w.get("best_oa_location") or {})]+(w.get("locations") or []):
   p=loc0.get("pdf_url")
   if loc0.get("is_oa") and isinstance(p,str) and p.startswith("https://"):pdf=p;break
 lang="中文" if w.get("language")=="zh" else "英文"
 return {"short":title[:65],"title":title,"year":int(date[:4]),"date":date,
   "venue":source.get("display_name") or "OpenAlex索引","category":classify(title),
   "level":"每日新收录 · 待人工精读","link":link,"pdf":pdf,"arxiv":None,"code":None,
   "take":"自动收录的文献元数据，尚未进行论文正文审读。","why":"请核对创新点、实验数据和适用性。",
   "scenarios":scenes(title),"kind":"研究论文（自动检索）","language":lang,
   "linkVerified":False,"openalex_id":wid,"doi":w.get("doi"),"citation_count":w.get("cited_by_count",0)}
def main():
 now=dt.datetime.now(dt.timezone.utc);since=(now-dt.timedelta(days=180)).date().isoformat()
 old=json.loads(DEST.read_text(encoding="utf-8")) if DEST.exists() else {}
 byid={p["openalex_id"]:p for p in old.get("papers",[]) if p.get("openalex_id") and p.get("date","")<=now.date().isoformat() and not re.search(r"grand slam|tennis",p.get("title",""),re.I)}
 ok=[];errors=[]
 for q in QUERIES:
  try:
   for w in query_openalex(q,since):
    p=record(w)
    if p:byid[p["openalex_id"]]=p
   ok.append(q)
  except urllib.error.HTTPError as e:errors.append(q+": HTTP "+str(e.code)+" "+e.read(400).decode("utf-8","replace"))
  except (urllib.error.URLError,TimeoutError,ValueError,KeyError) as e:errors.append(q+": "+str(e)[:160])
  time.sleep(.25)
 if not ok:raise SystemExit("All OpenAlex queries failed: "+"; ".join(errors))
 papers=sorted(byid.values(),key=lambda p:(p.get("date",""),p.get("citation_count",0)),reverse=True)[:600]
 payload={"updated_at":now.isoformat(),"count":len(papers),"source_queries_ok":ok,"partial":bool(errors),"errors":errors,"papers":papers}
 DEST.parent.mkdir(exist_ok=True,parents=True)
 DEST.write_text(json.dumps(payload,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
 print(f"Indexed {len(papers)} records; success={len(ok)}, errors={len(errors)}")
if __name__=="__main__":main()
