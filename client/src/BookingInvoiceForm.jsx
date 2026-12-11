import React, { useState } from 'react';

const categories = ['Adult', 'Child', 'Infant'];
const genders = ['Male', 'Female', 'Other'];
export const paymentTypes = ['Bank Transfer', 'UPI', 'Cash', 'Card', 'Other'];
const today = () => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata', year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};
const INR = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n/100);
const paise = n => Math.round((Number(n)||0)*100);
const guest = () => ({name:'',age:'',gender:'Male',category:'Adult'});
const payment = () => ({amount:'',date:today(),paymentType:'Bank Transfer'});

// Terms transcribed from the reference invoice; review before issuing.
const defaultTerms = `This booking requires a minimum non-refundable amount as stated in the Advance Paid section.
Our tour will start from the airport and end at the airport.
50% payment has to be deposited at the time of booking, the remaining balance will have to be deposited on visa arrival.
Only Zaad e Raza will have the right to change the date of departure of the tour.
If there is a sudden increase in the rates of travel tickets, visa fees, or taxes, the traveler will have to pay the increased amount.
If the baggage weight exceeds the airline's limit, the traveler is responsible for the excess baggage fees.
The traveler will have to manage their own luggage loading and pickup.
The Zaad e Raza will not be responsible for any delay, damage, lost baggage, or changes to the program due to unforeseen circumstances (e.g., bad weather, strikes, flight delays, or natural calamity), and the deposited amount will not be refunded in such cases.
Accommodation sharing partners in one city (e.g., Mecca Sharif) may differ in the next city (e.g., Madina Sharif).
If the traveler is stopped due to any deficiency in their passport, ticket, or visa during the tour, the Zaad e Raza will not be responsible, and no refund will be issued.
If a passenger dies during the journey, handling and expenditure will be at the discretion of Zaad e Raza, and no amount shall be refunded from the deposited payment.
Any amount will not be refunded after Booking.`;

export default function BookingInvoiceForm({initial, notify, close, onSaved, api, Modal, Field}) {
  const [customer,setCustomer] = useState({name:initial?.name||'',email:initial?.email||'',phone:initial?.phone||'',address:''});
  const [issueDate,setIssueDate] = useState(today);
  const [primary,setPrimary] = useState({age:'',gender:'Male',category:'Adult',passportNo:'',dateOfIssue:'',dateOfExpiry:'',placeOfIssue:''});
  const [details,setDetails] = useState({packageName:initial?.packageName||'Umrah Package',travelDate:String(initial?.travelDate||'').slice(0,10),departureCity:'Delhi',roomSharing:'',packageDays:'',specialRequest:''});
  const [guests,setGuests] = useState(()=>Array.from({length:Math.min(99,Math.max(0,Math.floor(Number(initial?.travellers)||1)-1))},guest));
  const [rates,setRates] = useState({Adult:'',Child:'0',Infant:'0'});
  const [payments,setPayments] = useState([]);
  const [terms,setTerms] = useState(defaultTerms);
  const [discount,setDiscount] = useState('0');
  const [taxRate,setTaxRate] = useState('0');
  const [busy,setBusy] = useState(false);
  const counts = Object.fromEntries(categories.map(c=>[c,[primary,...guests].filter(g=>g.category===c).length]));
  const subtotal = categories.reduce((s,c)=>s+counts[c]*paise(rates[c]),0);
  const total = subtotal-paise(discount)+Math.round((subtotal-paise(discount))*Number(taxRate||0)/100);
  const paid = payments.reduce((s,p)=>s+paise(p.amount),0);
  const invalid = paise(discount)>subtotal || paid>total;
  const field = (label,obj,set,key,type='text',required=false,extra={}) => <Field key={key} label={label}><input type={type} required={required} value={obj[key]} onChange={e=>set(old=>({...old,[key]:e.target.value}))} {...extra}/></Field>;
  const select = (label,value,onChange,options) => <Field label={label}><select value={value} onChange={e=>onChange(e.target.value)}>{options.map(v=><option key={v}>{v}</option>)}</select></Field>;
  const editGuest = (i,k,v)=>setGuests(old=>old.map((g,j)=>j===i?{...g,[k]:v}:g));
  const editPayment = (i,k,v)=>setPayments(old=>old.map((p,j)=>j===i?{...p,[k]:v}:p));
  async function submit(e){
    e.preventDefault(); if(invalid||busy)return;
    setBusy(true);
    try {
      const result=await api('/invoices','POST',{customer,issueDate,dueDate:issueDate,enquiryId:initial?._id||'',discount,taxRate,booking:{primary,packageDetails:details,guests,rates,terms:terms.split('\n').map(s=>s.trim()).filter(Boolean)},paymentHistory:payments});
      notify(`Invoice ${result.number} created`);onSaved();
    } catch(error){notify(error.message,true);} finally{setBusy(false);}
  }
  return <Modal title="Create booking confirmation invoice" wide close={close}>
    <form onSubmit={submit}>
      <div className="formsection"><h3>Primary traveler details</h3><div className="formgrid">
        {field('Name',customer,setCustomer,'name','text',true)}
        {field('Mobile number',customer,setCustomer,'phone','tel')}
        {field('Email',customer,setCustomer,'email','email')}
        {field('Address',customer,setCustomer,'address')}
        {field('Age',primary,setPrimary,'age','number',true,{min:0,max:120,step:1})}
        {select('Gender',primary.gender,v=>setPrimary(o=>({...o,gender:v})),genders)}
        {select('Fare category',primary.category,v=>setPrimary(o=>({...o,category:v})),categories)}
        <Field label="Booking date"><input type="date" required value={issueDate} onChange={e=>setIssueDate(e.target.value)}/></Field>
        {field('Passport number',primary,setPrimary,'passportNo')}
        {field('Date of issue',primary,setPrimary,'dateOfIssue','date')}
        {field('Date of expiry',primary,setPrimary,'dateOfExpiry','date')}
        {field('Place of issue',primary,setPrimary,'placeOfIssue')}
      </div></div>
      <div className="formsection"><h3>Package details</h3><div className="formgrid">
        {field('Package name',details,setDetails,'packageName','text',true)}
        {field('Travel date',details,setDetails,'travelDate','date',true)}
        {field('Departure city',details,setDetails,'departureCity','text',true)}
        {field('Room sharing',details,setDetails,'roomSharing','text',true,{placeholder:'Quint Sharing (5 Bed)'})}
        {field('Package days',details,setDetails,'packageDays','number',true,{min:1,max:365,step:1})}
        {field('Special request',details,setDetails,'specialRequest')}
      </div></div>
      <div className="formsection"><h3>Additional traveling guests</h3><p className="muted">The primary traveler is automatically included in the PDF and totals.</p>
        {guests.map((g,i)=><div key={i} className="formsection"><div className="formgrid">
          <Field label={`Guest ${i+1} name`}><input required value={g.name} onChange={e=>editGuest(i,'name',e.target.value)}/></Field>
          <Field label="Age"><input required type="number" min="0" max="120" step="1" value={g.age} onChange={e=>editGuest(i,'age',e.target.value)}/></Field>
          {select('Gender',g.gender,v=>editGuest(i,'gender',v),genders)}
          {select('Fare category',g.category,v=>editGuest(i,'category',v),categories)}
        </div><button type="button" className="secondary" onClick={()=>setGuests(old=>old.filter((_,j)=>j!==i))}>Remove guest</button></div>)}
        <button type="button" className="secondary" disabled={guests.length>=99} onClick={()=>setGuests(o=>[...o,guest()])}>+ Add guest</button>
      </div>
      <div className="formsection"><h3>Cost breakdown</h3><div className="formgrid">
        {categories.map(c=>field(`${c} price (₹) — ${counts[c]} traveler(s)`,rates,setRates,c,'number',counts[c]>0,{min:0,max:999999999,step:'0.01'}))}
        <Field label="Discount (₹)"><input type="number" min="0" step="0.01" value={discount} onChange={e=>setDiscount(e.target.value)}/></Field>
        <Field label="Optional tax (%)"><input type="number" min="0" max="100" step="0.01" value={taxRate} onChange={e=>setTaxRate(e.target.value)}/></Field>
      </div></div>
      <div className="formsection"><h3>Payment transaction history</h3>
        {payments.map((p,i)=><div key={i} className="formsection"><div className="formgrid">
          <Field label="Amount (₹)"><input type="number" required min="0.01" step="0.01" value={p.amount} onChange={e=>editPayment(i,'amount',e.target.value)}/></Field>
          <Field label="Date"><input type="date" required value={p.date} onChange={e=>editPayment(i,'date',e.target.value)}/></Field>
          {select('Payment type',p.paymentType,v=>editPayment(i,'paymentType',v),paymentTypes)}
        </div><button type="button" className="secondary" onClick={()=>setPayments(old=>old.filter((_,j)=>j!==i))}>Remove payment</button></div>)}
        <button type="button" className="secondary" disabled={payments.length>=100} onClick={()=>setPayments(o=>[...o,payment()])}>+ Add payment</button>
      </div>
      <p className="muted">Review the agency terms below before issuing the invoice.</p><Field label="Terms & conditions (one term per line)" wide><textarea rows={7} value={terms} onChange={e=>setTerms(e.target.value)} placeholder="Enter approved agency terms here"/></Field>
      <div className="totals">{[['Subtotal',subtotal],['Discount',-paise(discount)],['Tax',total-subtotal+paise(discount)],['Total package price',total],['Advance paid',paid],['Pending balance',total-paid]].map(([label,n])=><div key={label}><span>{label}</span><strong>{INR(n)}</strong></div>)}</div>
      {invalid&&<p>Discount or payments exceed the allowed total.</p>}
      <div className="actions"><button type="button" className="secondary" onClick={close}>Cancel</button><button className="primary" disabled={busy||invalid}>{busy?'Creating…':'Create invoice'}</button></div>
    </form>
  </Modal>;
}
