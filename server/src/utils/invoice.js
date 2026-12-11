export const fail=(message,status=400)=>Object.assign(new Error(message),{status});
export const clean=(v,max=300)=>String(v??'').trim().slice(0,max);
export function money(v){if(v===''||v===null||v===undefined) return 0; if(!/^\d{1,9}(\.\d{1,2})?$/.test(String(v))) throw fail('Enter valid non-negative amounts (maximum two decimals).');return Math.round(Number(v)*100);}
export function calculate(input){
 if(!Array.isArray(input.items)||input.items.length<1||input.items.length>15) throw fail('Add 1–15 invoice items.');
 const items=input.items.map(x=>{const description=clean(x.description,150),quantity=Number(x.quantity),unitPaise=money(x.rate);if(!description||!Number.isSafeInteger(quantity)||quantity<1||quantity>10000)throw fail('Every item needs a description and positive integer quantity.');return {description,quantity,unitPaise,amountPaise:quantity*unitPaise};});
 const subtotalPaise=items.reduce((s,x)=>s+x.amountPaise,0),discountPaise=money(input.discount),paidPaise=money(input.paid),taxRate=Number(input.taxRate??0);
 if(!Number.isSafeInteger(subtotalPaise)||!Number.isFinite(taxRate)||taxRate<0||taxRate>100||Math.round(taxRate*100)/100!==taxRate||discountPaise>subtotalPaise)throw fail('Invalid discount, tax rate or total.');
 const taxPaise=Math.round((subtotalPaise-discountPaise)*taxRate/100),totalPaise=subtotalPaise-discountPaise+taxPaise;
 if(!Number.isSafeInteger(totalPaise)||paidPaise>totalPaise)throw fail('Payment cannot exceed the total.');return {items,subtotalPaise,discountPaise,taxRate,taxPaise,totalPaise,paidPaise};
}
export function dateValue(v){const s=clean(v,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||Number.isNaN(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s)throw fail('Use a valid invoice date.');return s;}
export const paymentStatus=i=>i.voided?'void':i.paidPaise>=i.totalPaise?'paid':i.paidPaise?'partial':'unpaid';
