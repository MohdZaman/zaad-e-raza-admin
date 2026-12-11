import PDFDocument from 'pdfkit';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export { buildBooking, bookingPayment } from './bookingValidation.js';

const asset = name => {
  const path = fileURLToPath(new URL(`../../assets/${name}`, import.meta.url));
  return existsSync(path) ? readFileSync(path) : null;
};
const rs = paise => 'Rs. ' + (Number(paise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const date = value => value ? String(value).slice(0, 10).split('-').reverse().join('/') : '-';

export function renderBookingPdf(invoice, res) {
  const i = invoice, b = i.booking, p = b.packageDetails, c = i.customer, a = b.primary;
  // Only local, administrator-controlled image files are used; no public signature URL.
  const logo = asset('logo.png');
  const signature = i.voided ? null : asset('signature.png');
  const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
  // Validate image formats before sending headers.
  if (logo) doc.openImage(logo);
  if (signature) doc.openImage(signature);
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${i.number}.pdf"`, 'Cache-Control': 'no-store' });
  doc.on('error', error => res.destroy(error));
  doc.pipe(res);
  const W = doc.page.width, H = doc.page.height, X = 50, CW = W - X * 2, limit = H - 72;
  const navy = '#153957', ink = '#182638', border = '#c9d4e0', gold = '#bf951f';
  let y = 56;
  const str = value => value === null || value === undefined || value === '' ? '-' : String(value);
  function text(value, x, yy, width, opts = {}) {
    doc.font(opts.bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(opts.size || 10)
      .fillColor(opts.color || ink).text(str(value), x, yy, { width, align: opts.align || 'left', lineGap: 2 });
  }
  function line(yy, color = border) { doc.moveTo(X, yy).lineTo(W-X, yy).lineWidth(0.7).strokeColor(color).stroke(); }
  function watermark() {
    doc.save().fillOpacity(i.voided ? 0.16 : 0.045).rotate(-34, { origin: [W/2, H/2] });
    doc.font('Times-Bold').fontSize(64).fillColor(navy).text(i.voided ? 'VOID' : 'ZAAD E RAZA', 0, H/2-34, { width: W, align: 'center', lineBreak: false });
    doc.restore();
  }
  function nextPage() { doc.addPage(); y = 56; watermark(); }
  function ensure(height) { if (y + height > limit) nextPage(); }
  function section(title) {
    ensure(90); text(title, X, y, CW, { bold: true, size: 12, color: navy });
    y += 20; line(y); y += 8;
  }
  function row(values, widths, opts = {}) {
    const w = widths.map(f => f * CW);
    doc.font(opts.bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(opts.size || 10);
    const h = Math.max(24, ...values.map((v, k) => doc.heightOfString(str(v), { width: w[k]-16, lineGap: 2 }) + 14));
    if (h > limit - 56) throw new Error('Invoice table entry is too long');
    if (y+h > limit) { nextPage(); if (opts.repeat) opts.repeat(); }
    let xx = X;
    values.forEach((v,k) => {
      doc.rect(xx,y,w[k],h).fillAndStroke(opts.fill || '#ffffff',border);
      text(v,xx+8,y+7,w[k]-16,{bold:opts.bold, size:opts.size, color:opts.color,align:opts.right && k===values.length-1?'right':'left'});
      xx += w[k];
    });
    y += h;
  }
  const header = (values,widths,right=false) => row(values,widths,{fill:navy,color:'#ffffff',bold:true,right});
  const shade = n => n%2 ? '#f3f6f8' : '#ffffff';
  function pairs(rows) { rows.forEach((r,n) => row(r,[0.5,0.5],{fill:shade(n)})); y+=16; }
  watermark();
  if (logo) { doc.image(logo, W/2-30, y, {fit:[60,60],align:'center',valign:'center'}); y+=68; }
  doc.font('Times-Bold').fontSize(26).fillColor(navy).text('ZAAD E RAZA',X,y,{width:CW,align:'center'}); y+=35;
  doc.moveTo(W*0.285,y).lineTo(W*0.715,y).lineWidth(1.4).strokeColor(gold).stroke(); y+=9;
  text('PACKAGE CONFIRMATION DETAILS',X,y,CW,{bold:true,size:13,align:'center'}); y+=20;
  text(i.voided?'VOID - OFFICIAL INVOICE':'OFFICIAL INVOICE',X,y,CW,{bold:true,color:gold,align:'center',size:10}); y+=24; line(y,navy); y+=13;
  text('AGENCY CONTACT DETAILS',X,y,CW*0.57,{bold:true,color:navy});
  text('Invoice No: #'+i.number,X+CW*0.57,y,CW*0.43,{bold:true,align:'right'}); y+=16;
  text('Booking Date: '+date(i.issueDate),X+CW*0.57,y,CW*0.43,{align:'right'});
  text([i.business.name, 'Mobile: '+str(i.business.phone),'Email: '+str(i.business.email),'Address: '+str(i.business.address)].join('\n'),X,y,CW*0.57); y=Math.max(y+60,doc.y+18);
  section('PRIMARY TRAVELER DETAILS');
  pairs([[`Name: ${c.name}`,`Age: ${a.age} | Gender: ${a.gender}`],[`Mobile No: ${str(c.phone)}`,`Email: ${str(c.email)}`],[`Passport No: ${str(a.passportNo)}`,`Date of Issue: ${date(a.dateOfIssue)} | Date of Exp: ${date(a.dateOfExpiry)}`],[`Address: ${str(c.address)}`,`Place of Issue: ${str(a.placeOfIssue)}`]]);
  section('PACKAGE DETAILS');
  pairs([[`Travel Date: ${date(p.travelDate)}`,`Departure City: ${p.departureCity}`],[`Room Sharing: ${p.roomSharing}`,`Package Days: ${p.packageDays} Days`],[`Package: ${p.packageName}`,`Special Request: ${str(p.specialRequest)}`]]);
  section('TRAVELING GUESTS (INCLUDING PRIMARY)');
  const guestHeader=()=>header(['NAME','AGE','GENDER'],[0.55,0.2,0.25]); guestHeader();
  [a,...b.guests].forEach((g,n)=>row([g.name+(n===0?' (Primary)':''),g.age,g.gender],[0.55,0.2,0.25],{fill:shade(n),repeat:guestHeader}));
  nextPage(); section('COST BREAKDOWN');
  const costHeader=()=>header(['DESCRIPTION','AMOUNT'],[0.65,0.35],true); costHeader();
  let k=0;
  for (const fare of b.fares) {
    for (const r of [[fare.category+' Price:',rs(fare.unitPaise)],['Total '+fare.category+':',fare.quantity],['Total '+fare.category+' Price:',rs(fare.unitPaise*fare.quantity)]]) {
      row(r,[0.65,0.35],{fill:shade(k++),right:true,repeat:costHeader});
    }
  }
  if (i.discountPaise) row(['Discount:',rs(i.discountPaise)],[0.65,0.35],{right:true,repeat:costHeader});
  if (i.taxPaise) row([`Tax (${i.taxRate}%):`,rs(i.taxPaise)],[0.65,0.35],{right:true,repeat:costHeader});
  row(['Total Package Price:',rs(i.totalPaise)],[0.65,0.35],{fill:'#eef2f6',bold:true,right:true,repeat:costHeader});
  row(['Advance Paid:',rs(i.paidPaise)],[0.65,0.35],{fill:'#eefbf3',color:'#116735',bold:true,right:true,repeat:costHeader});
  row(['Pending Balance:',rs(i.totalPaise-i.paidPaise)],[0.65,0.35],{fill:'#fff0f0',color:'#ae2020',bold:true,right:true,repeat:costHeader}); y+=16;
  section('PAYMENT TRANSACTION HISTORY');
  const paymentHeader=()=>header(['ADVANCE PAID','DATE','PAYMENT TYPE'],[0.35,0.30,0.35]); paymentHeader();
  if (!i.paymentHistory?.length) row(['No payments recorded','-','-'],[0.35,0.30,0.35]);
  (i.paymentHistory||[]).forEach((v,n)=>row([rs(v.amountPaise),date(v.date),v.paymentType],[0.35,0.30,0.35],{fill:shade(n),repeat:paymentHeader})); y+=16;
  if (b.terms.length) {
    section('TERMS & CONDITIONS');
    for (const term of b.terms) {
      doc.font('Helvetica').fontSize(9.5);
      const h=doc.heightOfString(term,{width:CW-14,lineGap:2})+6; ensure(h);
      text('•',X,y,12,{size:9.5}); text(term,X+14,y,CW-14,{size:9.5}); y+=h;
    }
  }
  y+=8; ensure(125); line(y); y+=14;
  text('Issued by '+i.business.name+'.'+(signature?' Authorized signature image included.':' Computer-generated invoice.'),X,y,CW*0.56,{size:9,color:'#44566b'});
  const sx=X+CW*0.62, sw=CW*0.38;
  if(signature){doc.image(signature,sx,y,{fit:[sw,52],align:'right',valign:'center'});y+=58;}
  text(i.voided?'VOID - NOT VALID':'For '+i.business.name,sx,y,sw,{bold:true,color:navy,align:'right'}); y+=17;
  text(i.voided?'':'(Authorized Signatory)',sx,y,sw,{size:9,align:'right'});
  const pages=doc.bufferedPageRange();
  for(let n=0;n<pages.count;n++){
    doc.switchToPage(pages.start+n); const bottom=doc.page.margins.bottom; doc.page.margins.bottom=0;
    line(H-52); text(`${i.business.name} - Official Invoice #${i.number}`,X,H-40,CW*0.74,{size:8,color:'#60748b'});
    text(`Page ${n+1} of ${pages.count}`,X+CW*0.74,H-40,CW*0.26,{size:8,color:'#60748b',align:'right'}); doc.page.margins.bottom=bottom;
  }
  doc.end();
}
