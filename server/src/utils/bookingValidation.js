import { clean, fail, money, dateValue, calculate } from './invoice.js';

const categories = ['Adult', 'Child', 'Infant'];
const genders = ['Male', 'Female', 'Other'];
const methods = ['Bank Transfer', 'UPI', 'Cash', 'Card', 'Other'];
const optionalDate = value => value ? dateValue(value) : '';

function person(value = {}) {
  if (!value || typeof value !== "object") throw fail("Invalid traveler.");
  const name = clean(value.name, 120);
  const age = value.age === '' || value.age == null ? null : Number(value.age);
  if (!name || !Number.isInteger(age) || age < 0 || age > 120 ||
      !genders.includes(value.gender) || !categories.includes(value.category)) {
    throw fail('Each traveler needs a name, valid age, gender and fare category.');
  }
  return { name, age, gender: value.gender, category: value.category };
}

export function bookingPayment(value = {}) {
  if (!value || typeof value !== "object") throw fail("Invalid payment.");
  const amountPaise = money(value.amount);
  if (amountPaise <= 0 || !methods.includes(value.paymentType)) {
    throw fail('Enter a positive payment and select a payment type.');
  }
  return { amountPaise, date: dateValue(value.date), paymentType: value.paymentType };
}

export function buildBooking(body, customer) {
  const b = body.booking || {};
  const primary = person({ ...b.primary, name: customer.name });
  if (!Array.isArray(b.guests) || b.guests.length > 99) throw fail('Maximum 99 additional guests.');
  const guests = b.guests.map(person);
  const p = b.packageDetails || {};
  const packageDetails = {
    packageName: clean(p.packageName, 150),
    travelDate: dateValue(p.travelDate),
    departureCity: clean(p.departureCity, 100),
    roomSharing: clean(p.roomSharing, 100),
    packageDays: Number(p.packageDays),
    specialRequest: clean(p.specialRequest, 300)
  };
  if (!packageDetails.packageName || !packageDetails.departureCity || !packageDetails.roomSharing ||
      !Number.isInteger(packageDetails.packageDays) || packageDetails.packageDays < 1 || packageDetails.packageDays > 365) {
    throw fail('Complete the package details.');
  }
  const travelers = [primary, ...guests];
  const fares = categories.map(category => ({
    category,
    quantity: travelers.filter(t => t.category === category).length,
    unitPaise: money(b.rates?.[category])
  }));
  const rawPayments = body.paymentHistory || [];
  if (!Array.isArray(rawPayments) || rawPayments.length > 100) throw fail('Maximum 100 initial payments.');
  const paymentHistory = rawPayments.map(bookingPayment);
  const paidPaise = paymentHistory.reduce((sum, p) => sum + p.amountPaise, 0);
  const amounts = calculate({
    items: fares.filter(f => f.quantity).map(f => ({
      description: `${packageDetails.packageName} - ${f.category}`,
      quantity: f.quantity, rate: (f.unitPaise / 100).toFixed(2)
    })),
    paid: (paidPaise / 100).toFixed(2), discount: body.discount, taxRate: body.taxRate
  });
  if (!Array.isArray(b.terms) || b.terms.length > 40) throw fail('Maximum 40 terms.');
  const terms = b.terms.map(t => clean(t, 600)).filter(Boolean);
  const passport = {
    passportNo: clean(b.primary?.passportNo, 50),
    dateOfIssue: optionalDate(b.primary?.dateOfIssue),
    dateOfExpiry: optionalDate(b.primary?.dateOfExpiry),
    placeOfIssue: clean(b.primary?.placeOfIssue, 100)
  };
  if (passport.dateOfIssue && passport.dateOfExpiry && passport.dateOfExpiry < passport.dateOfIssue) {
    throw fail('Passport expiry cannot precede its issue date.');
  }
  return { ...amounts, booking: { primary: { ...primary, ...passport }, guests, packageDetails, fares, terms }, paymentHistory };
}

