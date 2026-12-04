"""Optional tokenizer measurement. Run only after choosing an open model/tokenizer."""
import argparse,json
from pathlib import Path
def main():
    p=argparse.ArgumentParser();p.add_argument('--tokenizer',required=True);a=p.parse_args()
    from transformers import AutoTokenizer
    t=AutoTokenizer.from_pretrained(a.tokenizer,trust_remote_code=False)
    rows=json.loads(Path('data/eval_set.json').read_text(encoding='utf-8'))
    results=[{'id':r['id'],'input_tokens':len(t.encode(r['input'],add_special_tokens=False)),'gold_output_tokens':len(t.encode(r['accepted'][0],add_special_tokens=False))} for r in rows]
    assert len(results)==len(rows) and all(x['input_tokens']>=0 for x in results)
    Path('data/token_counts.json').write_text(json.dumps({'tokenizer':a.tokenizer,'measured_text_only':True,'not_provider_billing_tokens':True,'rows':results},ensure_ascii=False,indent=2),encoding='utf-8')
if __name__=='__main__':main()
