# ResolveDesk frontend

Next.js 16, React 19, TypeScript ও Tailwind CSS। এই প্যাকেজে শুধু frontend আছে।

## লোকাল সেটআপ

Node.js 24 এবং npm ব্যবহার করুন। ZIP extract করে Git Bash-এ চালান।

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

Windows PowerShell-এও এই কমান্ডগুলো চলে। npm install-এর জন্য ইন্টারনেট প্রয়োজন। আগে থেকে .env.local থাকলে সেটি সংরক্ষণ করুন।

## Shared demo

http://localhost:3000/sign-in থেকে demo role বেছে নিন। সরাসরি http://localhost:3000/dashboard?demo=Customer দিয়েও শুরু করতে পারবেন।

1. Customer থেকে New ticket খুলে Other বাছুন। Subject দিন Parcel missing #7812। Description দিন My order #7812 shows delivered but I did not receive my parcel.
2. একই browser profile এবং একই ঠিকানায় Manager হয়ে Team inbox থেকে টিকিটটি Agent-কে assign করুন।
3. Agent হয়ে Suggest category পরীক্ষা করুন। Find duplicates পরীক্ষার জন্য একই order number দিয়ে আরেকটি ticket তৈরি করুন। Public reply দিয়ে Customer হিসেবে উত্তরটি দেখুন।
4. Admin হয়ে Platform ও Settings দেখুন।

Demo-তে তথ্য ও sample attachment এই browser-এর IndexedDB-তে থাকে। Reset demo দিলে ডেমোর পরিবর্তন মুছে যাবে। Demo-তে category ও duplicate suggestion শব্দ ও order number মিলিয়ে তৈরি হয়। এখানে আসল গ্রাহকের তথ্য দেবেন না।

## Backend ও Google sign-in

.env.local ফাইলে BACKEND_ORIGIN-এ Express API-এর origin দিন, যেমন http://localhost:5000। শেষে /api/v1 দেবেন না। NEXT_PUBLIC_API_URL=/api/v1 এবং NEXT_PUBLIC_USE_MOCK_API=false রাখুন। Backend-এর APP_ORIGIN-এ frontend origin দিন। Google sign-in এর জন্য NEXT_PUBLIC_GOOGLE_CLIENT_ID-তে backend-এর সঙ্গে মেলা web client ID দিন এবং Google OAuth client-এ frontend origin নিবন্ধন করুন। কোনো client secret frontend-এ রাখবেন না। পরিবর্তনের পর dev server restart করুন।

বাস্তব account, API, AI এবং SLA job-এর জন্য আলাদাভাবে configured backend ও প্রয়োজনীয় worker চালু রাখতে হবে।

## Production

```bash
npm run build
npm start
```

Vercel-এ frontend ফোল্ডারটি Root Directory হিসেবে বাছুন। Build-এর আগে environment variables সেট করুন।
