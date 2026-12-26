---
title: 'Privacy Policy'
description: 'What the Universal S3 Client app and this website do with your data: keys stay in the Keychain of your device. No account, no analytics, no server of ours.'
layout: '~/layouts/MarkdownLayout.astro'
---

_Last updated_: December 26, 2026

Universal S3 Client is an app for iPhone, iPad and Mac that opens S3 buckets. It is published by Consulting WEB3 & Data VV LIMITED, a company registered in Malta ("we"). This page says what the app and the website universals3client.com do with your data.

In short: the app has no account, no analytics and no server of ours. What you type in it stays on your device and goes only to the storage provider you chose.

## The app

### What stays on your device

To open a bucket, you give the app a provider, a bucket name, a region or a server address, an access key and a secret key. The app saves each connection in the Keychain of your device. We never receive any of it: the app has no server of ours to send it to.

Like other Keychain items, saved connections can be part of an encrypted backup of your device. The app itself does not copy them anywhere.

The app keeps no copy of your files. A file you preview or edit is held in memory while you look at it.

### What leaves your device

The app talks to the storage provider of each connection. It sends that provider the requests you ask for (list a folder, upload, rename, copy, delete, read a file), signed with your keys, over HTTPS. Your provider sees these requests and your IP address, as it does with any S3 tool, and handles them under its own privacy policy.

When you create a share link, the app computes a presigned URL on your device. Anyone who has the link can read that file until the link expires (1 hour, 1 day or 7 days, as you choose). The link is not sent to us.

One exception concerns older versions. Up to and including version 26.12.0, the app also called a Google address (`clients3.google.com/generate_204`) about once a minute to find out whether the device was online. It was the default behaviour of a network library. The request carried nothing from the app, but Google could see your IP address, as any website you visit does. Later versions do not make this request.

### Photos and files

The app opens the photo picker or the Files picker only when you choose to upload something. It reads the items you select, to upload them to your bucket, and nothing else.

### Analytics, advertising, tracking

There is none. The app contains no analytics, advertising or crash-reporting component, and it does not track you across apps or websites.

Apple gives every developer aggregated figures about their app, such as download counts, and crash reports from people who agreed to share them in their device settings. These figures come from Apple and do not identify you.

### Deleting your data

To delete a connection, open it for editing and choose "Remove from App". To delete all of them, go to Settings and choose "Remove All Buckets". Both erase the connection and its keys from the Keychain. Your bucket and its files are not affected.

iOS can keep Keychain items after an app is deleted. If you plan to delete the app, remove your connections in the app first.

## The website

universals3client.com is a static site hosted by Cloudflare. It has no account, no form, no cookie, no analytics script and no advertising.

Like any web host, Cloudflare processes the technical data of each request (IP address, browser, page requested, date and time) to deliver the pages and to protect the site, under its own privacy policy. We do not use this data to identify visitors.

We read the statistics that search engines give site owners, such as the searches that led to the site and how often a page was shown or clicked. They are aggregated and say nothing about who you are.

Links to the App Store, to GitHub and to storage providers lead to sites that have their own policies.

## If you write to us

If you send us an e-mail or open an issue on GitHub, we use your message and your address to answer you, and keep them for as long as the exchange needs. Issues on GitHub are public.

## Your rights

We hold no personal data about the people who use the app. The technical data processed when you visit the website is handled for our legitimate interest in running the site and keeping it secure.

If the law of your country gives you rights over your personal data, such as access, correction, deletion or objection under the GDPR, you can exercise them by writing to the address below. You can also complain to a data protection authority. In Malta, it is the Office of the Information and Data Protection Commissioner.

## Children

The app is a tool for people who manage cloud storage. It is not directed at children, and it collects no data from anyone.

## Changes to this policy

When this policy changes, the new version is published on this page with its date. The history of the file is public in the [repository of the app](https://github.com/vincentventalon/UniversalS3Client).

## Contact

- By e-mail: [operations@vincentventalon.com](mailto:operations@vincentventalon.com)
- For anything that is not private: [an issue on GitHub](https://github.com/vincentventalon/UniversalS3Client/issues)
