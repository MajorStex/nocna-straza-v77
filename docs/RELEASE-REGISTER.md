# Registar izdanja Noćne straže

Dopunjavati novim zapisima; ne brisati prethodne. Datum poslednje provere GitHub main grana: 2026-12-03.

## V266 — stvarno objavljen 2026-11-28
- Status: prethodno odobrena i tehnički verifikovana LIVE objava; ne tvrditi da su svi istorijski workflow-i zeleni. Konačno stabilno zatvaranje prema novom pravilu zahteva razjašnjenje preostalih provera.
- Klijent: 534c46bd68ec766559e461f2a465515d8ba9c14e
- Relay: e254b42048c1d42d3609460418f4db98b7336704
- Kompatibilnost: klijent V266 / relay V266; arenaBuild 168, arena protokol 140. Relay podržava i stare V264 sobe.
- Promene: Temple lavirint, uspavani čuvari i buđenje, bezbedan SOLO Temple/Cave restore, ograničen Anti-Camping bez nagrada, rolling kompatibilnost i QA dokaz. Sedmodnevni MP save nije deo V266.
- LIVE klijent: https://nocna-straza-v77.stefanstevic1996.workers.dev/
- LIVE relay: https://nocna-straza-relay.stefanstevic1996.workers.dev/health
- Preview klijent: https://feature-v266-temple-maze-revival-nocna-straza-v77.stefanstevic1996.workers.dev/
- Preview relay: https://feature-v266-temple-maze-revival-nocna-straza-relay.stefanstevic1996.workers.dev/health
- Cloudflare client build: 37ef90a5-f803-41c1-983d-10a8ae14ac2c; version ID f67a419e-4a32-44a8-840e-104ec81baa53.
- Cloudflare relay build: 169d214d-921b-4029-b7b4-4d55ec0b4c54; version ID e57b9948-47b0-4303-b197-0c40fec7e1f7.
- Dokazi prethodne objave: [produkcijski Chromium i asseti](https://github.com/MajorStex/nocna-straza-v77/actions/runs/46152938837), [tačan par i 27 Node testova](https://github.com/MajorStex/nocna-straza-v77/actions/runs/46152939006), [produkcijski 2/6 peer i legacy](https://github.com/MajorStex/nocna-straza-v77/actions/runs/46152786467), [120 s Preview stress](https://github.com/MajorStex/nocna-straza-v77/actions/runs/46152504773), [backup provera](https://github.com/MajorStex/nocna-straza-v77/actions/runs/46152504524).
- Rezultati: 40/40 prijavljenih klijentskih provera pre promocije; 27/27 Node paketa preko Workers Builds; 41 predprodukcijska komanda; Preview 1834 zajednička tick-a bez nepodudaranja; produkcijski WebSocket 2/6 i legacy soba; Chromium 412x844 i 1440x900. Ne predstavlja višesatno igranje na fizičkim telefonima.
- Ograničenja: privatni GitHub runner i dalje ne izvršava svoje jobove; stari klijentski workflow-i uključuju zastarele markere, nedostajuće deploy kredencijale i nerazjašnjene funkcionalne provere. Ne proglašavati sve CI provere zelenim.

## Prethodna produkcijska osnova — V264 klijent / V255 relay
- Klijent: 44d3bd4dd69502519b47fd998ad7de1f5e5cb4fb
- Relay: d68cf139719a3686b626c9234d7ca83c60dfb711
- Backup grana u oba repozitorijuma: backup/pre-v266-2026-11-28; SHA potvrđeni 2026-11-28.
- Prethodno pripremljeni rollback commitovi: klijent 8411ea7e2960b5390b29a83f86fb758efab60e14, relay 89953d9764c1f3914214cb6c26a8b31b396f37dd (ne pretpostaviti da su trajno dostupni bez provere; backup grane su trajni izvor). Stvarni rollback nije izvršen.
- Prethodni produkcijski datum izdanja nije ponovo utvrđen. Ne izmišljati datum.

## V267 — rezervisana sledeća oznaka, nije objavljena
Nema novog gameplay izdanja ili deploymenta samo zbog uvođenja ove procedure.

## V267 — LIVE verified 2026-12-01
- Client acb119e6165d6e90e7491ed0d57cd66481323cbb; relay bd14f9a89be7a5487ca07a00c41c229ca359fc94.
- Production assets and compatible relay verified by Actions 46617302201 and 46617302139; 38 server suites.
- V268 is an unpublished candidate; preserve V266 rollback references.

## V268 — LIVE verified 2026-12-03
- Klijent: f30962c7433f0b26f565dcb1c33f112a50ce1f50; relay: 91ec8ea57dfb4c2a3a494ac3e7fbfa1ed340d3f3.
- LIVE klijent: https://nocna-straza-v77.stefanstevic1996.workers.dev/ ; relay: https://nocna-straza-relay.stefanstevic1996.workers.dev/health?clientRelease=268
- Cloudflare client build f0a319e6-953f-4fcd-8429-85fc2f290886, version 038b4837-e89a-41e4-8e27-449aafb1b4ea; relay build fa7f24d9-47f7-416d-ad51-a9a5336f68e1, version a944ab7e-cdf0-40e5-a737-ec0b75810e9e. 100% traffic both.
- 30/30 client PR workflows; 11/11 relay PR workflows; 40/40 production server suites. Candidate exact two/six legacy WebSockets, reconnect and host continuity, authenticated isolated MP and persistence tests. Actual production Chromium mobile 412x844 and desktop 1440x900 boot/SOLO/time/KILLS; actual production Classic 4-player stress.
- Production proof: [exact deployed pair](https://github.com/MajorStex/nocna-straza-v77/actions/runs/47059386698), [production browser + exact assets](https://github.com/MajorStex/nocna-straza-v77/actions/runs/47059386593), [production four-player Classic](https://github.com/MajorStex/nocna-straza-v77/actions/runs/47059387039).
- V267 rollback refs in both repositories: backup/pre-v268-v267-live; client acb119e6165d6e90e7491ed0d57cd66481323cbb, relay bd14f9a89be7a5487ca07a00c41c229ca359fc94. Cloudflare previous versions client 29082aa9-a4bc-4880-9fa1-7d317a9d249a, relay 4da7d616-fb1f-46ec-8e7c-5400ff6052c1.
- Limits: no authenticated multi-phone live V268 New Zone session was executed. 21 historic main workflows also failed on V267; do not describe all CI as green. V168 old verifier release list updated after promotion; V108 rerun requested after browser shutdown on third viewport. Production secrets not exposed or replaced. No rollback performed.
