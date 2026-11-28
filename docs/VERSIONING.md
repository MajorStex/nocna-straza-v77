# Obavezno verzionisanje Noćne straže

Pravilo vlasnika od 2026-11-28. Važi za klijent MajorStex/nocna-straza-v77 i relay MajorStex/nocna-straza-relay.

1. Svaka završena funkcionalna izmena ima GitHub commit; svaki commit je sledljiv i istorija ostaje sačuvana.
2. Zvanična izdanja imaju jedinstvene rastuće oznake VNNN. Razvojni commitovi i Preview buildovi identifikuju se oznakom kandidata i punim SHA; nisu zasebna zvanična izdanja.
3. Kandidat nije odobreno stabilno izdanje dok se ne završe kritične provere i ne postoji odobrenje vlasnika. Izričito zabeležiti eventualne neuspešne provere; nikada ih isključivati radi zelenog statusa.
4. Sledeća oznaka posle V266 je V267, kada postoje stvarne izmene i odobrenje izdanja. Ne menjati broj samo radi prikaza. Dokumentacioni commit sam po sebi ne menja verziju igre.
5. Sinhronizovati oznaku u HTML, meniju, HUD-u, cache ključevima i relay health markeru gde je potrebno. Verzija APK paketa i wire protocol vode se odvojeno.
6. Dopuniti postojeći public/development-log.md bez brisanja prethodnih zapisa. Za svako izdanje dopuniti docs/RELEASE-REGISTER.md, sa datumom, punim SHA klijenta i relaya, funkcionalnim promenama, testovima i dokazima, Preview i LIVE adresama, deployment/version ID i prethodnim stabilnim parom.
7. Eksplicitno evidentirati kompatibilan par klijent–relay. Pre objave proveriti tačne artefakte, SOLO/MP, 2–6 igrača, reconnect, host migraciju, mobilni/desktop i bezbedan povratak.
8. Produkciju objaviti samo na postojećim projektima uz odobrenje, prvo kompatibilni relay pa klijent, uz proveru stvarnog LIVE linka, verzije, hashova i pokretanja igre. GitHub push ili uspešan Preview nisu dokaz LIVE objave.
9. Sačuvati prethodne commitove i backup reference oba repozitorijuma. Rollback bez force-push-a ili brisanja istorije, uz proveru kompatibilnosti i ponovnu LIVE potvrdu. Ne prepisivati release oznake.
10. Ako je stanje neprovereno, označiti ga kao takvo. Razlikovati razvoj, Preview, LIVE deployment i odobrenu stabilnost. Nikada ne prijavljivati uspeh samo na osnovu broja verzije.

Ovo je pisana procedura, ne automatski CI enforcement. Buduće promene moraju je primeniti.
