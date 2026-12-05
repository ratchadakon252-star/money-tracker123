# จดตังค์ v2

แอปจดรายรับรายจ่าย ใช้ได้ทั้งมือถือและคอม ข้อมูลตรงกันทุกเครื่อง ใช้ตอนไม่มีเน็ตได้

## ต่างจากเวอร์ชันเดิมอย่างไร

| เรื่อง | เดิม | ตอนนี้ |
|---|---|---|
| เข้าระบบ | พิมพ์อีเมลอะไรก็ได้ ไม่มีรหัส | Google หรืออีเมลกับรหัสผ่าน (Firebase Auth) |
| สิทธิ์ข้อมูล | `allow read, write: if true` | แต่ละคนเห็นแค่ข้อมูลตัวเอง และเช็กรูปแบบข้อมูลทุกครั้ง |
| ที่เก็บข้อมูล | 4 ที่ (localStorage, Firestore, ไฟล์ JSON, Sheets) | Firestore ที่เดียว พร้อมแคชออฟไลน์ |
| เซิร์ฟเวอร์ | `server.ts` (Express) | ไม่มี ใช้ Firebase อย่างเดียว |
| จำนวนเงิน | ทศนิยม (float) | สตางค์เป็นจำนวนเต็ม ยอดรวมไม่เพี้ยน |
| วันที่ | `toISOString()` ได้วันเมื่อวานช่วงตี 0-7 | ใช้วันตามเวลาเครื่อง |
| ลบรายการ | กลับมาเองตอนซิงก์ | ลบจริง และกด "ย้อนกลับ" ได้ |
| สรุปทางอีเมล | Gmail (ต้องให้ Google ตรวจแอป) | ปุ่มแชร์ ส่งเข้า LINE ได้ |
| Google Sheets | ซิงก์ ล้างชีตทุกครั้ง | ส่งออก CSV เปิดใน Sheets ได้ |
| AI | ส่งรายการและโน้ตไปที่ AI, ถ้าพังก็แต่งคำตอบให้ | ส่งแค่ยอดรวมแต่ละหมวด, ถ้าพังก็บอกตรงๆ |
| นำเข้า CSV | ซ้ำได้ | นำเข้าไฟล์เดิมซ้ำ รายการไม่เบิ้ล |
| ลบบัญชี | ไม่มี | มี (App Store บังคับ) |
| เทสต์ | ไม่มี | มีเทสต์ของเงิน วันที่ สรุป CSV และการเช็กข้อมูล |

## ใช้ใน Google AI Studio (ไม่ต้องลงอะไร)

1. เปิด [AI Studio](https://aistudio.google.com) > **Build** > สร้างแอปเปล่า
2. กด **+** ในช่องพิมพ์ > **Upload Zip file** > เลือกไฟล์ zip นี้
3. ถ้า AI ในนั้นเริ่มแก้โค้ดเอง ให้กดหยุด
4. พิมพ์บอก AI ว่า:

   > เชื่อม Firebase ให้แอปนี้ (Authentication แบบ Google และ Email/Password, Firestore) ใช้ firestore.rules ที่มีอยู่ ห้ามแก้โค้ดอื่น อ่าน AGENTS.md ก่อน

5. รอให้มีไฟล์ `firebase-applet-config.json` แล้วแอปจะเปิดได้เอง
6. ตอนเข้าระบบด้วย Google ให้เปิดแอปในแท็บใหม่ก่อน เพราะหน้าพรีวิวเปิดหน้าต่าง Google ไม่ได้

เช็กหลังเชื่อม:

- ใน Firebase console > Firestore > Rules ต้องไม่มี `if true`
- ถ้าจะใช้ปุ่มความเห็นจาก AI ให้เปิด **Firebase AI Logic** ในคอนโซลด้วย

แอปอ่านค่าจาก `firebase-applet-config.json` ก่อน ถ้าไม่มีจึงอ่านจาก `.env.local`

## เริ่มใช้บนคอม

ต้องมี Node.js 20 ขึ้นไป

1. สร้างโปรเจกต์ที่ [Firebase console](https://console.firebase.google.com)
2. เปิด **Authentication** แล้วเปิด **Google** กับ **Email/Password**
3. เปิด **Firestore Database**
4. เพิ่มเว็บแอป แล้วคัดลอกค่า config
5. คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ค่า
6. รันคำสั่ง:

```bash
npm install
npm test
npm run dev
```

แล้วเปิด `http://127.0.0.1:3000`

## ขึ้นเว็บจริง

```bash
npm install -g firebase-tools
firebase login
firebase use --add
npm run build
firebase deploy --only firestore:rules,hosting
```

ก่อนเปิดให้คนอื่นใช้:

- เปิด **App Check** (reCAPTCHA Enterprise) แล้วใส่ `VITE_APPCHECK_SITE_KEY` ถ้าไม่เปิด คนนอกอาจใช้โควตา AI ของคุณได้
- เปิด **Firebase AI Logic** ในคอนโซล ถ้าจะใช้ปุ่มความเห็นจาก AI ไม่ใช้ก็ลบ `VITE_AI_MODEL` ทิ้ง
- ใส่โดเมนจริงใน Authentication > Settings > Authorized domains

## ติดตั้งลงเครื่อง

- **มือถือ Android (Chrome):** เมนู ⋮ > ติดตั้งแอป
- **iPhone (Safari):** ปุ่มแชร์ > เพิ่มไปยังหน้าจอโฮม
- **คอม (Chrome, Edge):** ไอคอนติดตั้งในช่อง URL

## โครงโค้ด

```
src/
  lib/        ส่วนคิดเลขและข้อมูล ไม่ยุ่งกับหน้าจอ มีเทสต์
    money.ts      แปลงและแสดงจำนวนเงิน (สตางค์)
    dates.ts      วันที่ตามเวลาเครื่อง ปี พ.ศ.
    summary.ts    ยอดรวม แยกหมวด แยกวัน งบ
    csv.ts        ส่งออกและนำเข้า กันสูตร Excel
    validate.ts   เช็กข้อมูล (ตรงกับ firestore.rules)
    repo.ts       อ่านเขียน Firestore
    auth.ts       เข้าระบบ ลบบัญชี
    advice.ts     AI ผ่าน Firebase AI Logic
  screens/    หน้าจอหลัก 5 หน้า
  ui/         ชิ้นส่วนที่ใช้ร่วมกัน
firestore.rules   สิทธิ์ข้อมูล
```

## ขั้นต่อไป (ถ้าจะขึ้นสโตร์)

ห่อด้วย Capacitor ต้องเปลี่ยนการเข้าระบบ Google ไปใช้ `@capacitor-firebase/authentication` เพราะป๊อปอัปใช้ในแอปมือถือไม่ได้
