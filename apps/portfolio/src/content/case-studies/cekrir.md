
---
title: "Building Cekrir, an intelligent household package delivery system"
shortDesc: "Built an Android prototype that connects AI assisted shipment registration, ESP32 barcode detection, CCTV, delivery notifications, and QRIS payments into a household delivery experience."
projectName: "Cekrir"
order: 8
featured: false
visual: "cekrir"
category: "side-project"
tags:
  - Vue
  - TypeScript
  - Capacitor
  - FastAPI
  - PostgreSQL
  - ESP32
  - IoT
  - AI
---

## Overview

Cekrir is a household package delivery system that connects physical package arrivals with digital shipment records. The idea is to help households know when a package has arrived without relying on someone at home to manually inform the recipient.

I built the project with Vincentius Arnold Fridolin as a team of two for Plugin I/O Hack, a hackathon held in November and December 2026. The prototype combines an Android application, an ESP32 camera, CCTV, AI assisted shipment registration, courier tracking, push notifications, and a payment gateway.

The project also gave me an opportunity to work with embedded systems again after five years of focusing primarily on software development.

The source code and technical documentation are available in the [Cekrir GitHub repository](https://github.com/ahmadnaufal-f/cekrir). The [project introduction video](https://github.com/ahmadnaufal-f/cekrir/blob/main/docs/cekrir_introduction.mp4) explains the product concept and intended user experience.

## Project context

The hackathon encouraged participants to develop their own ideas, integrate public APIs and AI, and explore how their products could be monetised.

We chose to address package delivery because courier tracking and physical package arrival are separate experiences. A tracking service can report shipment progress, while a household still needs a way to identify and record what actually arrived at its door.

We wanted to connect those experiences through a combination of existing hardware, a dedicated scanner, and a mobile application.

## My role

I led product planning and software development, working with Vincent, who handled most of the hardware development.

My responsibilities included:

• Defining the product scope, user journeys, and technical direction
• Designing and implementing the mobile application with Vue and Capacitor
• Contributing to backend development, API integration, and authentication
• Defining the interfaces between the mobile app, backend, and IoT devices
• Exploring CCTV integration and shipment tracking services
• Coordinating the implementation, integration, and demonstration of the prototype

## The problem

A household may receive several packages for different people throughout the day. Someone at home may accept a delivery without immediately informing the intended recipient, while a conventional CCTV system requires manual monitoring to identify what arrived.

There are two related challenges: identifying an expected package before delivery, and connecting the physical arrival of that package to its digital record.

The system also needs to remain useful for households with limited technical knowledge, particularly when setting up the hardware.

## Goals

• Reduce manual data entry when registering expected packages.
• Detect a physical package arrival using an ESP32 camera.
• Associate detected tracking numbers with shipment records.
• Capture delivery evidence through a selected CCTV camera.
• Notify household members when a package arrives.
• Provide guided device setup and a paid installation option.
• Deliver an Android prototype within the hackathon timeframe.

## Product approach

The main journey starts before a package arrives. A user uploads an order screenshot, reviews the information extracted by AI, and saves an expected shipment. They can then check its progress through the courier tracking integration.

When a package is presented to the ESP32 camera, a proximity sensor triggers the scanning flow. The backend decodes the barcode and uses the tracking number to find the shipment. A matching record is updated to delivered, while a previously unknown package can create a new delivery record.

The selected CCTV camera provides a separate delivery photo. A push notification is intended to bring the recipient directly to the corresponding delivery details.

The application also provides household member management, device registration, and setup guidance so the delivery workflow can be shared within a receiving location.

## Architecture

The project is organised as a monorepo containing three applications.

• Frontend: Vue 3, TypeScript, Vite, and Capacitor
• Backend: Python, FastAPI, SQLAlchemy, PostgreSQL, and Redis
• Firmware: Arduino C++ and PlatformIO for ESP32

The backend coordinates authentication, shipment records, device submissions, AI analysis, courier lookups, CCTV capture, payments, and notifications. PostgreSQL stores persistent records, while Redis supports live application events. External services include OpenAI for screenshot analysis, BinderByte for shipment tracking, Firebase Cloud Messaging for push notifications, and Midtrans for QRIS payments.

```txt
Order screenshot → Mobile app → Backend → AI analysis → Expected shipment

ESP32 camera → Backend barcode decoder → Shipment record
                                      → CCTV photo request
                                      → Delivery notification

Installation request → Backend → Midtrans QRIS → Payment status
```

The ESP32 and CCTV have different responsibilities. The ESP32 captures the barcode for identification, while the CCTV provides visual context for the delivery event.

## Technical decisions

### Vue and Capacitor for mobile delivery

I used Vue and Capacitor to reuse web development skills while accessing native Android capabilities, including push notifications. This also keeps the web application reusable for future platforms, although iOS support would still require configuration and device testing.

### AI as an input assistant

Instead of requiring users to manually copy tracking information from an order page, the backend accepts a screenshot and returns structured shipment fields. The user reviews the extracted information before saving it, keeping the final shipment record under their control.

### Server side barcode decoding

The ESP32 uploads a bounded JPEG frame to the backend, where the barcode is decoded using Python and ZXing. This separates camera capture and network responsibilities from barcode processing, which can be updated independently of the firmware.

Ambiguous or unreadable frames should not create shipment records. The tradeoff is that scanning depends on network access and backend availability.

### Separate arrival detection from courier tracking

Courier tracking provides information about shipment progress, while a physical scan establishes that a package has reached the registered location. The backend can record an arrival even when a courier lookup fails. This prevents an external tracking service from becoming a prerequisite for recording a physical event.

### Durable records and asynchronous integrations

The backend stores shipment and notification records in PostgreSQL. Redis supports live events, while Firebase Cloud Messaging provides the native push delivery channel. CCTV capture is handled separately so a photo failure does not invalidate an accepted arrival.

The prototype still needs more robust background processing and retry policies before it could support dependable operation at scale.

## Business model

We recognised that some users might benefit from Cekrir without having the technical knowledge to configure an ESP32 or CCTV camera themselves.

To address this, we designed an optional paid installation service. Users can request an installation, review a quotation, and proceed through a QRIS payment flow integrated with Midtrans.

This allowed us to explore monetisation as part of the product experience rather than treating payment as an unrelated feature. The service remains a proposed business model. Customer demand, pricing, and installation operations have not been validated.

## Results

The project resulted in a working development prototype with an Android build and a connected hardware and software architecture. The implemented scope includes:

• AI assisted shipment registration and review
• Expected shipment records and courier tracking integration
• ESP32 camera submission and backend barcode decoding
• CCTV delivery photo integration
• Household member and device management
• Firebase push notification integration
• Installation ordering and Midtrans QRIS checkout
• Automated Android APK builds through GitHub Actions

The payment flow failed during our live hackathon demonstration, despite working in earlier desktop testing. The cause was not established. The project did not win the competition, and the prototype should not be regarded as a production ready service. Hardware reliability, mobile integration testing, device security, and commercial validation remain areas for further work.

## What I learned

Cekrir gave me practical experience building across application, backend, hardware, and external service boundaries. It also reinforced how important it is to design for partial failures when a single user journey depends on several independent systems.

The experience changed how I think about product scope. Every feature had a reasonable purpose, but the combined integration and testing effort was more than we had anticipated. A smaller set of validated user journeys would have given us more time to prepare a dependable demonstration.

I want to carry that lesson into future product development by accounting for the full cost of a feature, defining a stable release earlier, and treating the communication of a product's value as part of the work itself.
