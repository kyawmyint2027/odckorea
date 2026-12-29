// ဤဖိုင်တွင် "" ကြားထဲသာ ဖြည့်ပါ။

// ၁. Google Sheets: Apps Script မှ ရသော Web app လိပ်စာ (…/exec)
const SHEET_URL = "https://script.google.com/macros/s/AKfycbwgXEo1DfHP_j9IA-MEt7KWr9ARRleVLH--hG6_204eGUjrLBx-tFKD4kNL6A9PIvxv/exec";

// ၂. လှူဒါန်းရန် အခြားအကောင့်များ
//    number ဗလာဖြစ်နေလျှင် "မကြာမီ ထည့်ပေးပါမည်" ဟု ပြပါမည်။ holder = အကောင့်အမည်
const ACCOUNTS = [
  { name: "NUGPay", number: "", holder: "" },
  { name: "Spring Development Bank (SDB)", number: "", holder: "" },
];

// ၃. PVC (People's Victory Challenge) စာမျက်နှာရှိ အကောင့်များ — ODC နှင့် သီးသန့်
const PVC_ACCOUNTS = [
  { name: "NUGPay", number: "", holder: "" },
  { name: "Spring Development Bank (SDB)", number: "", holder: "" },
];
