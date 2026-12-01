# Registar izdanja Noćne straže

Dopunjavati novim zapisima; ne brisati prethodne. Datum poslednje provere GitHub main grana: 2026-11-28.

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
