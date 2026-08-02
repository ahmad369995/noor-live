# صورة إنتاج خفيفة لخادم نور لايف — تصلح لـ Railway / Fly / أي مزوّد
FROM node:20-alpine

WORKDIR /app

# تثبيت الاعتماديات أولاً (طبقة مخزّنة)
COPY package*.json ./
RUN npm install --omit=dev

# نسخ بقية الكود
COPY . .

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

CMD ["npm", "start"]
