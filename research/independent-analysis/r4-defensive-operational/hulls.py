"""Representative non-weapon tabletop field reconciliation."""
from pathlib import Path
from fractions import Fraction
import json, hashlib

# Transcribed from version 3 sheet headings, not inferred from faction.
SHEETS={
 'earth-omega-v3-2e-sf':('omega.pdf','518ec9a6f62b6faf1e2cc7fcb49733396be39dfee913fbc0bae21894dabfe6d6',(1,1),(1,1),3,(3,3),(2,2),(3,1),0,0,(16,18)),
 'centauri-primus-v3-2e-sf':('primus.pdf','8cd2c51fa15cd652a2b625a97c8f8c4773810d28be422dc248bdf9a2abe2c9bc',(2,3),(2,3),3,(3,3),(2,2),(2,1),0,0,(16,17)),
 'centauri-vorchan-v3-2e-sf':('vorchan.pdf','04d59dec44a446771c50aa5e617d90652ff96e758b7b4617c5e05d68a1e76af9',(1,2),(1,3),2,(2,2),(1,1),(2,1),4,8,(12,14)),
 'minbari-sharlin-v3-2e-sf':('r3source0.pdf','706b3262da09bef3c4af114ccb7aaf8279db8c7388af50cfb39999d33572b452',(4,3),(1,1),5,(5,5),(4,4),(4,1),0,1,(15,19)),
 'narn-gquan-v3-2e-sf':('r3source1.pdf','5684ae20c3aa5b9b87c92d1dd68a30ddee95031715cae9e538bceae44f595de2',(2,3),(2,3),3,(2,2),(3,3),(3,1),0,0,(15,17))
}

def ratio(record,key,chart):
    r=record.get(key)
    if r is not None: return Fraction(r['numerator'],r['denominator'])
    # Legacy charts can validate displayed speeds, without inventing a stored ratio.
    return None

def reconcile(records, pdf_directory=None):
    index={r['id']:r for r in records}
    result={}
    for ident,(filename,digest,tc,td,acc,piv,roll,eng,extra,init,defence) in SHEETS.items():
        r=index[ident]
        if r['source'].get('sha256') not in (None,digest): raise ValueError('Revision changed '+ident)
        if pdf_directory and hashlib.sha256((Path(pdf_directory)/filename).read_bytes()).hexdigest()!=digest:
            raise ValueError('PDF changed '+ident)
        checks={
          'record_digest_present':r['source'].get('sha256')==digest,
          'acceleration':r['accelerationCost']==acc,
          'pivot':tuple(r['pivotCost'])==piv,
          'roll':tuple(r['rollCost'])==roll,
          'efficiency':(r['engineEfficiency']['power'],r['engineEfficiency']['thrust'])==eng,
          'surplus':r['extraPower']==extra,
          'initiative':r['initiativeBonus']==init,
          'defence':(r['defence']['forward'],r['defence']['aft'],r['defence']['port'],r['defence']['starboard'])==(defence[0],defence[0],defence[1],defence[1])}
        for label,key,chart,printed,minimum in [('turn','turnCostRatio','turnCost',tc,1),
                                                ('delay','turnDelayRatio','turnDelay',td,0)]:
            stored=ratio(r,key,chart)
            expected=Fraction(*printed)
            if stored is not None: checks[label+'_ratio']=stored==expected
            checks[label+'_chart']=all(v==max(minimum,(n*printed[0]+printed[1]-1)//printed[1])
                                      for n,v in enumerate(r[chart],1))
            if not r[chart]: checks[label+'_chart']=False
        result[ident]=checks
    return result

if __name__=='__main__':
    import sys
    records=json.loads(Path(sys.argv[1]).read_text())
    result=reconcile(records,sys.argv[2] if len(sys.argv)>2 else None)
    print(json.dumps(result,indent=2))
    if not all(all(v for k,v in c.items() if k!='record_digest_present') for c in result.values()): sys.exit(1)
