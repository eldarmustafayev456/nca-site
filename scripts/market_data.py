"""Validate and adapt the owner's WDI snapshot without changing the source JSON."""
import hashlib,json
from decimal import Decimal
from pathlib import Path
EXPECTED={'DK','FI','IS','NO','SE','KZ','KG','TJ','TM','UZ'}
GROUPS={'nordic':{'DK','FI','IS','NO','SE'},'central_asia':{'KZ','KG','TJ','TM','UZ'}}
def load_snapshot(path):
 path=Path(path);raw=json.loads(path.read_text(),parse_float=Decimal)
 assert isinstance(raw.get('countries'),list),'Expected the supplied country-array snapshot'
 countries=raw['countries'];assert len(countries)==10 and {c['iso2'] for c in countries}==EXPECTED
 indicators={m['wdi_code']:{k:m[k] for k in ['label','unit','year','definition','source_url','api_url']} for m in raw['indicators'].values()}
 normalized={'retrieved_at':raw['retrieved_on'],'dataset_updated_on':raw['dataset_updated_on'],'attribution':raw['attribution'],'methodology':raw['methodology'],'source_snapshot_sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'indicators':indicators,'countries':{},'regional_totals':{}}
 for c in countries:
  assert c['region'] in GROUPS and c['iso2'] in GROUPS[c['region']]
  values={}
  for key,m in raw['indicators'].items():
   value=c['values'][key];assert isinstance(value,(int,Decimal)) and value>0
   values[m['wdi_code']]={'value':float(value) if isinstance(value,Decimal) else value,'year':m['year'],'unit':m['unit'],'country_code':c['iso2'],'source_url':c['sources'][key],'retrieved_at':raw['retrieved_on']}
  normalized['countries'][c['iso2']]={k:c[k] for k in ['name','capital','region']}
  normalized['countries'][c['iso2']]['values']=values
  if c.get('methodology_note'):normalized['countries'][c['iso2']]['methodology_note']=c['methodology_note']
 for region in raw['regions']:
  members=[c for c in countries if c['region']==region['id']]
  assert len(members)==5 and {c['iso3'] for c in members}==set(region['members'])
  normalized['regional_totals'][region['id']]={}
  for key,m in raw['indicators'].items():
   total=sum(Decimal(str(c['values'][key])) for c in members)
   # Input totals can differ by sub-cent precision from decimal arithmetic.
   assert abs(total-Decimal(str(region['values'][key])))<Decimal('0.01'),(region['id'],key)
   normalized['regional_totals'][region['id']][m['wdi_code']]=float(total) if '.' in str(total) else int(total)
 return normalized
