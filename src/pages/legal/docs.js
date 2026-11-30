/*
 * Terms, privacy and refund policy. Plain language on purpose.
 * Operator: Sangjin Ouh (sole proprietor), California. Review with a lawyer before scaling.
 */
export const CONTACT = 'hello@getwhileyouareaway.com'
export const OPERATOR = 'Sangjin Ouh'
export const EFFECTIVE = 'November 10, 2026'
export const PRICE = '$9.99'

export const DOCS = {
  terms: {
    title: 'Terms of Service',
    intro: `These terms are the agreement between you and ${OPERATOR}, who runs While You’re Away (“we”, “us”) from California. By buying or using the service you agree to them. If something here is unclear, write to ${CONTACT}.`,
    sections: [
      ['What the service is', [
        'While You’re Away lets you prepare letters, photos, voice notes and short videos before a goodbye, and hand the person you’re writing to (the “recipient”) a private link where those letters open over time.',
        'It includes an AI guide that helps you plan the letter box and find what to say. It does not write your letters for you, and what it suggests may be imperfect. You decide what goes in.',
      ]],
      ['Who can use it', [
        'You must be at least 18 to buy a letter box. Recipients can be any age; if you write to a child, you are responsible for what you send them.',
      ]],
      ['Price and payment', [
        `A letter box costs ${PRICE}, paid once, or $19.99 with the keepsake book (every letter and reply gathered into a book to print or save as a PDF). The keepsake book can also be added later for $10. There is no subscription and nothing renews. Payments are processed by Stripe; we never see or store your card number.`,
        'One payment covers one letter box for one recipient, including the planning conversation, the writing companion (up to a fair-use limit of 300 messages), and hosting as described below.',
      ]],
      ['Refunds', [
        'You can get a full refund within 14 days of purchase, for any reason. The details are in our Refund Policy.',
      ]],
      ['How long your letter box stays online', [
        'We keep each letter box available to its recipient for at least one year after the day you meet again, or at least two years from purchase if you didn’t set a date, whichever is later. If we ever need to shut the service down, we will email you at least 60 days before and give you a way to download your letters, photos and voice notes.',
      ]],
      ['Your content', [
        'What you write and upload stays yours. You give us permission to store it, process it (for example, resizing photos and sending parts of the planning conversation to our AI provider to generate replies), and show it to the people who have your recipient’s link. We use it only to run the service for you.',
        'Anyone with the link can open the letter box, so share it only with your recipient. Letters stay sealed on our servers until their day; we don’t send sealed letters to the recipient’s phone early.',
        'Replies your recipient writes are shown to you.',
      ]],
      ['What you agree not to do', [
        'Don’t upload anything you don’t have the right to share, anything illegal, anything that harasses or threatens someone, or sexual content involving anyone under 18. Don’t try to break, overload or get around the security of the service.',
        'We may remove content or close a letter box that breaks these rules. If we do, we’ll tell you why when we can.',
      ]],
      ['Availability', [
        'We work to keep the service running and your letters safe, but we can’t promise it will never be interrupted, and things like signed photo links expire and refresh. Please keep your own copies of anything irreplaceable.',
      ]],
      ['Disclaimers and limits', [
        'The service is provided “as is”. To the extent the law allows, we are not liable for indirect or consequential losses, and our total liability for any claim is limited to the amount you paid for the letter box. Nothing here limits rights you have under consumer protection law that can’t be waived.',
      ]],
      ['Changes and law', [
        'We may update these terms. If a change is material, we’ll email you or show a notice on the site before it takes effect. These terms are governed by the laws of the State of California, USA.',
      ]],
      ['Credits', [
        'Stickers: Microsoft Fluent Emoji (MIT License, Copyright Microsoft Corporation); Noto Emoji by Google (Apache License 2.0); Twemoji, Copyright 2020 Twitter, Inc and other contributors, licensed under CC BY 4.0 (creativecommons.org/licenses/by/4.0). Full notices at /stickers/LICENSE.txt.',
      ]],
      ['Contact', [`${OPERATOR}, California, USA · ${CONTACT}`]],
    ],
  },

  privacy: {
    title: 'Privacy Policy',
    intro: 'Your letters are some of the most personal things you’ll ever write. This page explains exactly what we collect, why, and who else touches it.',
    sections: [
      ['What we collect', [
        'From you (the sender): your email address; the names, dates and answers you give while planning; your letters, photos, videos, voice notes and signature; the planning and writing-companion conversations; and your payment status from Stripe (not your card number).',
        'From your recipient: the replies they write and which letters they’ve opened, with the date. We don’t ask recipients to create an account or give their email.',
        'Chats you bring in (optional): if you add an exported chat (KakaoTalk, WhatsApp, iMessage, Instagram, Messenger, LINE or pasted text), it is read and counted in your own browser. Photos, videos and voice notes are counted, never opened. The numbers and a selection of messages (not the whole chat) stay in your browser’s local storage until you ask us to find moments in it, or remove it. Searching your chat happens in your browser too, and the full chat is kept only while that page is open.',
        'When your recipient is invited to write letters back for the days before you meet, the letters they have opened and their replies are sent through our server to our AI provider to find what these letters changed: moments such as a misunderstanding a letter cleared up, each shown with the exact words it came from, on that invitation. It is read again only when something new was written, at most once a day. We keep the moments it finds with your letter box; either of you can hide any of them, for both of you. It never scores your relationship or says who was right. When you ask us to find moments, that selection and the numbers are sent through our server to our AI provider, once, to find shared moments, things you often say, plans you made and earlier goodbyes, each with the one line it comes from. How you make up after a hard day is looked for only if you tick that option first. We keep what it finds with your letter box, including those short quoted lines so you can check each finding, and we discard the selection after the reading. We don’t store the chat itself on our servers, and nothing found appears on a letter unless you put it there.',
        'To recognise the same chat if you bring it in again, we keep a short code made from its first message (not the message itself) and the date of its last message, so only new messages are read the second time. Only bring in a chat between you and your recipient.',
        'Your account: you sign in with Google, Apple, an emailed code or, in Korea, Kakao. From those services we receive your email address and an account ID (and your name or profile picture if that service shares it); we use them only to sign you in and save your letter box.',
        'Limits on the AI guide: to keep the free planning fair and stop automated misuse, we count AI requests per account, and per network address for one day. The address is stored only as a one-way scrambled value, never the address itself.',
        'Technical data: our hosting provider keeps standard server logs (such as IP address, browser type and time of request) for security and troubleshooting. Your draft is also saved in your own browser’s local storage so you don’t lose work.',
        'Usage data: we count which pages and buttons people use, from first visit to finished letter box, so we can find where people get stuck. Each event has a page name, the date, and a random visitor ID stored in your browser. It never contains your name, email, letters or recipient link. We also keep which site or campaign sent you.',
      ]],
      ['How we use it', [
        'Only to run the service: to save your letter box, show it to your recipient on the right days, send you the emails you asked for (sign-in codes, evening writing questions you opted into, a reminder on the day you part), generate the AI guide’s replies, process payment, prevent abuse and fix problems.',
        'We don’t sell your information, we don’t use it for advertising, and we don’t read your letters except when you ask us to help with a problem or when we must to investigate abuse or comply with the law.',
      ]],
      ['Who else processes it', [
        'Stripe (payments) · Supabase (database, sign-in and file storage) · Google, Apple and Kakao (only if you choose to sign in with them) · Vercel (hosting) · Anthropic (the AI guide; the planning and companion conversations, a short summary of your letter box, and, if you bring in a chat, the selection of messages described above are sent to generate replies; when your recipient is invited to write back before you meet, the opened letters and the replies are sent to find what these letters changed) · Resend (sending email).',
        'Each processes data only to provide its part of the service to us.',
      ]],
      ['Cookies, tracking and “Do Not Track”', [
        'We don’t use advertising trackers, and we don’t let other parties collect information about your activity across other websites. We run our own simple usage counts, stored in our own database and not shared with an analytics or advertising company. When you decorate a letter, we also keep the design choices on their own: which paper pieces, letterings and colors you used and where they sit, with none of your words or photos and no name or email. We use them to make our designs and design suggestions better, including to train tools that suggest designs. We use your browser’s local storage for your draft, for the recipient’s offline view, and for the random visitor ID behind those counts.',
        'If your browser sends a “Do Not Track” or Global Privacy Control signal, we turn the usage counts off for you. Recipients opening a letter box are counted only as “a box was opened” or “a reply was sent”, with no visitor ID. Payments and refunds are recorded by our server from Stripe’s notifications.',
      ]],
      ['How long we keep it', [
        'We keep your letter box for as long as described in our Terms (at least one year after the day you meet again). You can ask us to delete your account and everything in it at any time by writing to us; we’ll do it within 30 days. Payment records are kept by Stripe as the law requires.',
      ]],
      ['Your choices', [
        `You can see and change your letters at any time while signed in. To get a copy of your data, correct something you can’t change yourself, or delete everything, email ${CONTACT}. You can turn off the evening writing emails with the link in any of them.`,
      ]],
      ['Children', [
        'The service isn’t meant for children to buy or use on their own, and we don’t knowingly collect personal information from children under 13. Parents sometimes create letter boxes for their children; if the recipient is under 13, please know that replies they type are stored and shown to you. If you think a child has given us personal information, write to us and we’ll delete it.',
      ]],
      ['Security', [
        'Letter boxes are reached only through a long random link; sealed letters stay on our servers until their day; photos and voice notes are kept in private storage and shown through links that expire after a few hours. No system is perfectly secure, so please don’t include passwords, ID numbers or financial details in your letters.',
      ]],
      ['Changes', [
        'If we change this policy in a way that matters, we’ll email you or show a notice on the site before it takes effect. The date at the top shows the latest version.',
      ]],
      ['Contact', [`${OPERATOR}, California, USA · ${CONTACT}`]],
    ],
  },

  refunds: {
    title: 'Refund Policy',
    intro: 'Writing these letters takes a lot of you. If it isn’t right for you, you shouldn’t pay for it.',
    sections: [
      ['14 days, any reason', [
        `Within 14 days of your purchase, you can get a full refund of what you paid, for any reason. Email ${CONTACT} from the address you used at checkout (or include it), and tell us it’s a refund request. You don’t have to explain.`,
      ]],
      ['After 14 days', [
        'After 14 days we generally don’t refund, because your letter box is being kept and delivered over many months. But if something on our side stopped it from working and we can’t fix it, we’ll refund you in full, at any time.',
      ]],
      ['What happens after a refund', [
        'We’ll close the letter box and its link within a few days, and send you your letters first if you ask. The money goes back to your original card through Stripe; banks usually take 5 to 10 business days to show it.',
      ]],
      ['Talk to us first', [
        'If something went wrong, please write to us before disputing the charge with your bank. We answer every email and a refund is faster for you.',
      ]],
    ],
  },
}
