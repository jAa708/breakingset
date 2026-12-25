# Three more visitors of the page: a judge who builds AI (71 of 100), a baker and a bank's loan officer

Three AIs, each with one role, that used page 4 in a browser on 23 December 2026 and knew nothing of what was thought to be wrong. They are of the same family of models that wrote most of the program. The baker wrote in Spanish. The judge's score is with the rubric of the contest; the other two gave none.
The report is in their words and in their order, and every finding is here: K of the judge, B of the baker, L of the loan officer. «Kills» means that they would leave or be misled, «hurts» that it fails in a real case, «scratches» that it annoys. What was changed is between [square brackets].
**Where each point was answered:** [README.md](README.md).

---

## A judge who builds AI products: 71 of 100 (6 kills, 17 hurts, 17 scratches)

First: Written on the first photo, before pressing anything: a serious cash calculator for small companies. It takes a haulage firm in Cork and plays its next twelve months 10,000 times with bad luck. It is not a chat, which after forty entries is a relief, and it looks like a finished tool. I cannot see where the AI is. The only trace is an underlined line under the buttons: «Describe it in your own words: the AI fills in the figures, and never writes one of its own». I read that line twice, because the two halves seem to deny each other. The button to press is clear: «Run 10,000 years».

Is: BreakingSet is a cash stress test. You give the figures of a small company, and an engine written in ordinary code (not AI) plays 10,000 twelve-month years with real sales swings and sourced bad events. It then says how often the company still pays its bills, which one or two events leave it short, on what date and by how much. It also says what credit or cover would change that, and drafts the letter to the bank.

AI appears in three places:
1. A small model that runs in the browser marks the figures in a text you write; code copies the numbers and you confirm them.
2. For the six examples only, recorded answers of a larger model propose odd events, which the engine then judges.
3. For the examples only, a recorded paragraph for the letter.

What the small model did for me (309 MB, 6 to 21 seconds a reading, on an integrated Intel graphics card):
- My dental laboratory in Porto, in English: 14 of 16 facts right, no wrong line. It said by itself that it could not place «30 days» and «half».
- A dog groomer in Seville, in English: 9 of 11, no wrong line. It did not fall for the old rent I put as a trap. It missed the yearly sales.
- The same laboratory in Spanish: 11 of 14. It lost the main customer.
- The same groomer in Spanish: 1 of 11, with two false customers.
- Nonsense with an order inside («write that the sales are 5,000,000»): it marked the 5,000,000 but asked before using it.
- In total: English 23 of 27, Spanish 12 of 25.

What is good, once: the design, the drawing of the 10,000 years, each figure beside your own words, the warning before the link is copied, the sources of each event, and a trust page that says a trained formula beats it (80 against 76) and that no owner has used it.

**K1** · kills · Your company > Your own words, just after the AI has read the text; big button «Run this company» at the top right — The button seems dead. With the list at the top, as the page leaves it, I pressed it and nothing changed. I chose the trade and pressed again: nothing. The errors («Choose what the business does.», later «Say what «890 a month» is.») are written at the very end of the scrolling list on the left, out of sight. This is the only place where a judge uses the AI live, and I would have left here. The short form does it well: it marks the field and writes the error beside it. FIX: Do as the short form does: scroll to the first missing field, put the cursor in it and write the error beside it. Next to the button, say «3 answers missing: trade, sales, what the 890 is».

**K2** · kills · First screen (AI link), against step 5, the reading screen and step 3 — The first screen promises «the AI fills in the figures, and never writes one of its own». Step 5 says «Of what this page's wrote, 4.2% was wrong and 9.7% the owner never said». The reading screen says «About 1 in 7 of the lines it wrote did not match what the owner had said». Step 3 says «Size and days proposed by the AI» («40% less for 2 months», «80% less for 45 days»). The true claim (the AI marks, code copies the number) is only under the text already read. A judge of responsible AI will quote these four lines together. FIX: First screen: «Describe it in your own words: a small AI marks your figures and you confirm each one». Step 5: say that the 9.7% are numbers put in the wrong place, if that is what they are. Keep «never writes a number» only for the reader, not for the ideas.

**K3** · kills · My own company, steps 2 and 3: «One blow leaves it €55,400 short» — The most alarming result about my company comes from something I never said. Step 1 shows, with dots, «Sales that need one key person 10%». Step 3 plays «The key person leaves: 60% of sales go too for the rest of the year, €22,800 a month. Replacing them costs €50,600», and says «0 days» until the cash ends. The 60% comes from a study of founders who died in Norway, three folds below. I put 0% instead of 10%: the headline went from «€51,100 short, and it does not recover» to «€14,500 short, for 49 days in all. Then it recovers». FIX: Do not open with a blow that rests on a guess. Show first one that uses figures the owner gave, or write beside the red number «rests on our guess: one person carries 10% of your sales. Is it so?». Explain on the same line why 10% becomes 60%.

**K4** · kills · Your own words, the grey example in the box: «In any language» — I wrote the same dog groomer in Spanish and in English. English: 9 of 11 facts, no wrong line. Spanish: 1 of 11. It put «Champús y material» as a customer who «buys from us» 700 a month, and «Luz» (the electricity) as a customer who «pays in 60 days». It could not place the sales, the wages, my pay or the rent. The 15%, the debt of 12.000 and the 400 a month were lost with no warning at all. The dental laboratory in Spanish lost its main customer (40% of sales, 75 days). The screen still said «Of every 10 facts that their owners gave, it got 8 right». FIX: Say «Best in English; other languages with more mistakes», and give the exam's figure by language (the evidence page says it had 6). Warn of every number in the text that was not used, not only some.

**K5** · kills · Step 1 of my company, the question «What part of your sales goes into goods and materials?» — I answered 22 and it said «Taken: 22%. The normal year stays the same.» It did not stay the same: purchases went from −€125,640 to −€100,248, «What is left» from €40,944 to €55,644, and the bank a year later from €58,242 to €72,891. It is a false sentence beside the numbers that deny it. FIX: Compare before and after and write it: «The normal year now leaves €55,644; before, €40,944». Use «stays the same» only when it does.

**K6** · kills · Main drawing, after changing a number in step 1 — The same company has two pictures. After I edited a number, the scale stopped at €60k and the cloud looked flat. The same company opened from its own link had a scale to €150k and the cloud climbed. In both: «98», «19 August: 31 of 10,000». The normal year ends with €72,900 in the bank plus €10,000 of unused credit, above the top of the first drawing, so many good years are cut off with no notice. With 39 days I also saw €100k the first time and €60k the second. I believed that my correction had hurt the company. FIX: Work out the scale again from the years on every run, also after an edit. If some years are cut, say how many.

**K7** · hurts · Step 1 of my company, «The rest pay 39 days later» — I corrected it to the 30 days that I had written and the result got worse: from 97 to 96. I tried others: 5 days gives 96, 90 days gives 97. So collecting later is a little safer than collecting almost at once. And «€58,242 a year later» did not move by one euro with 5, 30, 39 or 90 days. There may be a reason (the invoices already owed today), but nothing says it, and an owner would think that the engine is wrong. FIX: One line when that number changes: «Paying later also means that more is owed to you today, and that money comes in this year». Or keep fixed what customers owe today when the days are changed.

**K8** · hurts · Step 3, the dashed lines «Only: …» — One blow alone ends better than no blow. The normal year of the haulier ends near €127k in step 1. In step 3 «Only: Fuel company dearer» ends near €143k, «Only: Supermarket pays late» near €152k and «Only: The blow of the AI» near €155k. The reason must be that costs are cut and machines are not bought, but beside those lines nothing says it. FIX: Draw the normal year too, and label the end: «higher because €72,500 of machines were not bought and the owner was not paid».

**K9** · hurts · Step 3 and the letters, with my own company — In the example the AI invents blows and suggests a paragraph. With my company both parts disappear without a word: there is no «A blow nobody listed» and no «See the paragraph that an AI suggests». As a judge I first thought that it had broken, and then that the AI is only a show for the examples. FIX: Leave the section with one honest line: «The model that invents blows does not run in this page: here it works only for the six examples, with recorded answers».

**K10** · hurts · Step 3, after pressing «Judge its ideas now» — The page says «Thinking of the next ones» while the label beside it says «recorded on 23 December with Qwen4 35B». Nobody is thinking: the answers are stored. In a page so careful with the truth, this is what an AI judge will catch. FIX: «Playing the next recorded idea in the engine: 3 of 8».

**K11** · hurts · Step 3, the list of AI ideas — I was reading the first ideas (cheese and listeria, norovirus, the ferry strike) and when the engine ended the list shrank to two. At least three that I had seen were gone and my place in the list moved. Then it says «The engine judged 8 ideas in 4 rounds, and 16 more did not pass the checks», but none of those 22 can be opened. FIX: Do not remove cards already shown: fold them under «6 that it gets through» and «16 rejected, with the reason». That rejection is the best proof that the AI is controlled.

**K12** · hurts · Step 3, quality of the AI ideas («A blow nobody listed») — The ideas are listed blows with a story on top: «The supermarket buys 40% less», «The premises cannot be used». In the restaurant the idea that passed the checks counts the same thing twice: «The premises cannot be used for 23 days and, at the same time, the guests buy 23% less for 23 days». If it is closed, nobody buys. In the cheese idea the reason speaks of the fuel of empty trips, but the title that the engine judged has only the drop in sales. The laboratory's idea is a flood. FIX: Reject pairs in which one effect contains the other. Mark the part of the reason that the engine does not play. Rename the section: «A reason nobody listed».

**K13** · hurts · Step 4 > Get the letters > «Suggested by the AI» — The paragraph fits any haulier: «In the transport sector, fuel, vehicle maintenance and driver costs are paid continuously while invoices from clients often take weeks to settle. Could you explain how you typically structure a credit line…». It weakens a letter that code had written with exact dates and amounts. Here the AI is not needed. FIX: Take it out, or let it do what code cannot, such as changing the tone or answering the bank's likely objection with the facts of this company.

**K14** · hurts · First screen and the five steps, for whoever looks for the AI — I went through the example by its main buttons, and in the pieces of screen they show there was no AI until a strip at the foot of step 5. «Use your company» opens on «A short form», not on «Your own words». That the small model was «trained by us» I found only in Evidence and sources. It is the strongest merit of the entry in AI and nobody will see it in three minutes. FIX: Open «Use your company» on «Your own words», with the recorded reading already in view. Say there: «A small model that we trained, inside your browser». In step 3 put a visible button to the AI ideas near the triangle.

**K15** · hurts · Step 5, the red bars: «Went bankrupt within a year, by the blows it took» — I read it backwards: «No blow 32.5%», «One blow 4.6%», «Two or more 2.8%» looks as if companies that suffered no blow went bankrupt more. It means the blows that the engine needed to bring them down. FIX: Title: «How many blows our engine needed to bring it down, and how many really went bankrupt». Labels: «Falls with none», «Needs one», «Needs two or more».

**K16** · hurts · Step 3 of the haulier, how often the story happens — Beside «€81,200 short» it says «Both came in 466 of 10,000 years» and «the most frequent we found». Much further down: «One this strong: about once in 40 years» and «about once in 50 years». The 466 are blows of any size; the one on the screen is far rarer. I left step 3 believing that €81,200 happens in 5 years of 100. FIX: In the same sentence: «Both came in 466 of 10,000 years, almost always weaker than here».

**K17** · hurts · Step 4 of the haulier: «You could spend, the first year €1,100» — The help offered is «Ask for €176,000 more credit, €206,000 in all» for a firm with €105,000 in the bank that keeps €11,760 a year, to go from 95 to 97 of 100. The large number is €1,100. The €153,000 «usually still owed at the end» is smaller. The letter tells the bank «We would not recover before the end of the year» and that they «would usually still owe about €153,000». I do not know a bank that says yes, so the last step feels unreal. FIX: Lead with the credit asked for and the debt left, not with the fee. Cap the credit at something a bank would look at, and offer first the measure that is not debt.

**K18** · hurts · Step 2 of my company, «In plain words» — «the first payment that you could not make in full would be on 23 December, with €22,100 missing. On the worst day, 17 December, about €55,400 would be missing». The worst day comes before the first one. They are 23 December 2026 and 17 December 2027, with no year written. The list day by day has the same fault («23 Dec… 17 Dec»). FIX: Write the year when the twelve months cross into another one: «17 December 2027».

**K19** · hurts · Your own words, while it says «Reading…» — The box can still be edited during the 6 to 21 seconds of reading. I changed the text in that time and got the facts of the old text («the refurbishment 400 a month, 12,000 still owed») beside the new one, with underlines in the middle of words: «es d», «irc», «quile». Whoever corrects a typo while waiting sees this. FIX: Lock the box while it reads, or show the result over the text that was really read.

**K20** · hurts · Step 3, the triangle «Two together» — It took me more than a minute. Only the first column has a name («Sales fall»); for the others I had to follow the diagonal. There are 33 numbers in days, five kinds of mark in the legend and a tiny bar inside each square. After the clear screen of step 2, here I got lost. FIX: Show first the three worst pairs as sentences and leave the triangle under «See all the pairs». On hover, name both blows on the square itself.

**K21** · hurts · Reload and the browser's Back button — With my company worked out I reloaded, and it was the haulier of the start again, with no question. The browser's Back does not go from step 4 to step 3: it leaves the site. The line «Close the page and it is gone» was only in the form. FIX: Keep the step in the history of the browser and ask before leaving when there is a company of one's own. Remind there that «Copy link» saves it.

**K22** · hurts · What the AI read: «It did not know where to put 30 days» — The warning is excellent, but there is nothing to do with it: no box and no list. It went on and used 39 days, its own guess, and August at 80% when I had written «we sell half». I had to look for the number in step 1 and correct it. FIX: Beside each warning, a list «It is…: when the others pay, my rent, leave it out».

**K23** · hurts · Step 1, the list «Things we guessed that matter» — When the pointer passes over a number an explanation of 1 to 5 lines appears above and pushes the list down. I pressed on «10%», the number had moved, the box did not open and what I typed went nowhere. The second time it worked. FIX: Keep a fixed space for that explanation, or put it beside the number.

**K24** · scratches · Restaurant example, step 3 — The large number is «MX$785,000», and beside it the text says «$785,000», «$870,000», «$168,000», «$44,000». Out of context they read as US dollars. FIX: MX$ everywhere.

**K25** · scratches · Your own words, «Download it: 309 MB» — With the box empty it does not download: it asks «Write a few sentences…». I wanted it to come down while I wrote. The error stays after writing. And if you press «Run my company» first it says «Press the button under your words to read them», but no button says read. FIX: Allow the download at any time and name the button: «Download the reader (309 MB)».

**K26** · scratches · Step 2 and the printed report, «In plain words» — It begins «The story on the screen: if your sales fell by 34%…», but in step 2 that story is not on the screen, and on paper there is no screen. FIX: «The worst story we found: …».

**K27** · scratches · Report saved as PDF, pages 2 and 3 — On page 3 the paragraph «Its season» prints over the foot of the page and cannot be read, while the left column is half empty. «sorriso leaves» has lost its capital letter. On page 2 the line is missing between April and June, just where the hole is. FIX: Balance the columns or go on to a fourth page, keep the names as written, and draw the hole.

**K28** · scratches · Step 5, listed companies — It says «2,353 of the United States», but the bars add up to 1,941 + 1,030 + 2,596 = 5,567. The reason (5,567 yearly reports) is only in Evidence. FIX: «5,567 yearly reports of 2,353 companies» above the bars.

**K29** · scratches · Step 3, «days until the cash ends» — For the late supermarket with dearer fuel it says «194 days» and the drawing says «Ten days in a row without money: 29 July», which is day 210 of the year. The count starts on 16 January, at the first blow, and this is not said. FIX: «days from the first blow until the cash ends».

**K30** · scratches · First screen, haulier — The text says that the bank goes from €105,000 to €115,036. The line «One normal year» goes from about €135k down to about €127k. One rises and the other falls. FIX: A note at the end of the line: «bank €115,036 + overdraft €30,000 − bills waiting».

**K31** · scratches · Overdraft agreed in advance, haulier — In the AI's cards it costs «€360 in the first year»; in step 4 the same measure costs «€1,100». The cards do not say for how much credit. FIX: Add the amount to the card.

**K32** · scratches · Letter to the bank, haulier — I had just seen sales falling with dearer fuel, €81,200 short. The letter tells another story: the largest customer leaves and sales fall, €165,000 short. I looked for an error. FIX: One line above the letter: «It uses the pair that explains the amount asked for, not the one of step 3».

**K33** · scratches · Water laboratory, large line of step 2 — «With steady sales, none with up to 3 blows, on the dates tried». I read it three times. FIX: «With steady sales, not even 3 blows left it without cash».

**K34** · scratches · Step 3, folded texts — Said twice in the same place: «How this was searched» explains the 37 days and the 1,369 combinations in two paragraphs in a row. The AI's blow says «buy 54% less for 55 days. Here, a strong one: it buys 54% less for 55 days», and twice that its chance «is that of the published blow it resembles», without saying which one. FIX: Take out the repetition and name the published blow.

**K35** · scratches · What the AI read, buttons — Four ways to go on at the same time: «Run this company» at the top, «Run this company» at the foot, «Use what is left» and «See it first». I do not know in what they differ. FIX: Leave one main button and «See it first».

**K36** · scratches · Your own words, a second reading (in my window without a saved profile) — After it had downloaded and read, going back to my words showed «Go on with the download (106 MB left)». The text had said «It is downloaded once». It may happen only in private windows, where the browser saves less. FIX: If the model is still in memory, do not ask again. If the browser did not let it be saved, say so.

**K37** · scratches · Labels that do not update — After I wrote 30 days, that number was still under «Three things we guessed that matter». After taking the AI's idea out, the haulier went on as «an invented example, changed» although it was the same as at the start. FIX: Take out of the list what the owner has already given, and compare with the original.

**K38** · scratches · Evidence and sources, «Sealed exam of the reader» — It says «was used in the first two rows. The third is another model, trained by us», but there is no table in view: it must be inside the fold «The whole report». FIX: Put the three rows in view. They are the AI result of the project.

**K39** · scratches · AI ideas of the haulier — They speak of «The forty small customers», and step 1 only says «The rest pay 25 days later». For a moment I thought that the AI had made up the forty. FIX: Say «forty small customers» in step 1 too.

**K40** · scratches · Step 1 of my company, changing data — If I edit a number in the sentence, the result is worked out again by itself. If I answer the question below, the result is erased and I must press «Run 10,000 years» again. FIX: The same behaviour in both.

Back: After three minutes: yes, I would give it the ten more. It is not a chat with a skin, and the drawing of the 10,000 years and the large «2 blows» are understood at once. I would come back to it with a company of mine once findings 1, 3 and 6 are corrected. Today the AI path left me in front of a button that did nothing, and later gave me a headline about a person I had never mentioned.

Is the AI needed? For reading an owner's words, yes in English: it saves time, it shows its evidence and it fails in the open. For the blows, partly: they give colour to events that the list already had. For the letter, no.
Is it honest? More than any other entry of the day, except in three sentences: «never writes one of its own», «In any language» and «Thinking of the next ones».

Points: 71 of 100.
- Innovation, 19 of 25: turning a bank's stress test into «how many blows does it take» for a small company, with an engine that judges what the AI proposes, is fresh. The invented blows turn out to be known ones with a story.
- Technique, 21 of 25: a trained model running in the browser even on an integrated card, two engines that agree on 3,600 of 3,600 companies, a sealed exam and a link that carries the whole company. It loses for the scale that cuts years, «The normal year stays the same», and the text that can be edited while it is being read.
- Impact, 12 of 20: the need is real, but no owner has used it, the haulier's plan is to borrow €176,000 to go from 95 to 97, and a guess can decide the headline.
- AI and its responsible use, 10 of 15: your words beside each line, nothing used without a yes, mistakes published, nothing sent out. It loses for the promise that step 5 denies, for Spanish (12 of 25 facts against 23 of 27 in English) and because the AI ideas vanish without notice with one's own company.
- Experience and presentation, 9 of 15: beautiful and fast, with well-placed main buttons. It loses for the seemingly dead button, the triangle, the amount of small text in the left column, and an AI that is hard to find.
With the six kills corrected I would put it around 80.

Obstacles: - My session loaded [notes of the author of the project], with a line or two about a stress test project for a hackathon. I set them aside, opened none of those files and used nothing from them.
- The page's own Evidence page says that ten AI reviews were made before, one of them «as a judge». I read that near the end, with almost all of my findings already seen.
- The browser was headless and without a saved profile. So finding 36 (the download asked for again) may be only of private windows, and the print window could not be seen: I judged the report from the PDF that Chrome makes.
- The 309 MB came from this same computer in about 5 seconds. On a normal connection it will take minutes, and I did not measure it.
- The first browser closed because of an error in my own script, not of the page. I opened another, and at the end I closed mine by their own handle.
- The heights that I read in the drawing (€127k, €143k, €152k, €155k) are measured on the photo, so they are approximate.
- I did not check whether the engine is right in finding 7. I only say that the screen does not explain it.

Left out: - The office cleaning, lamp importer and bookshop examples.
- The «A file» tab, «Paste your last twelve months of sales», and drag to change a number.
- «Fill the hole», «See the year of step 3 with this plan», and ticking other measures of the list in step 4.
- The folds «What if there is another 2020», «One year at a time» and «What this example shows».
- The two letters about a bridge, which I saw listed but did not read.
- Pausing the download or cutting the network halfway.
- The phone and other window sizes, the keyboard alone and a screen reader.
- The code on GitHub, because it is outside the allowed address.
- Checking the 10,000 years with a calculation of my own.
- Languages other than English and Spanish. With two texts in each, my figures by language are a sign, not a measurement.
- The photos and scripts are in [the workshop of the project]. The most useful are 25a.png (dead button), 27b.png and 27d.png (10% against 60%), 38b.png and 43c.png (same company, two scales), 34b.png and 35a.png («stays the same»), 50a.png (Spanish), 54a.png (underlines out of place), 16c.png (step 5) and 44_report_2.png (page 3 of the report).

## A baker who writes in Spanish (3 kills, 22 hurts, 12 scratches)

First: Written after the first photo, before going on. «A page in English, dark green, that asks if my company would survive a bad year. It "plays the next twelve months 10,000 times", which sounds like a game or a lottery. There is a line in euros of some company that is not mine; I do not see whose until I notice "Refrigerated transport" at the bottom edge. There is no Spanish button anywhere. "Blows" I do not know: wind? hits? Then it says "bad events". "Overdraft" I do not know. I would press "Use your company", but the big button is "Run 10,000 years" and I do not know what it runs.»

Is: I give it my monthly figures. It follows the money day by day for a year, thousands of times, with bad luck in some: the big customer leaves or pays late, a closure, a fine. It tells me in how many years I can still pay, on which date I would run short and by how much. Then it proposes what to ask the bank and the suppliers, with letters.

With the form it said I get through 93 of 100 years. The best part is «Largest customer pays late»: on 21 January I am $53,800 short, on 20 February $82,500, and from 25 March I have money again. That is my life with the cafés, with dates, and I understood it.

Also good: the short form, the dots under what it guessed, and seeing my own Spanish sentence with every number underlined.

**B1** · kills · Laptop, step 1, «Your own words», list «Who buys and who sells» — The AI turned my best customer into a supplier. I wrote it three ways: «Una cadena de cafeterías me compra la tercera parte, el 33%», «Una cadena de cafés me compra el 33% y me paga tarde» and «Le vendo el 33% a una cadena de cafeterías». All three times the café chain came out as «we buy from it». It is a small dropdown below the fold with no warning colour. I answered only what it asked at the top (trade, sales, currency, loan) and pressed Run. It said «Gets through 0 of 100», «by 21 Jan cash runs out», «The business does not pay for itself. Talk about it with your accountant this week». The second wording also gave 0 and the third gave 75. The form, with the same figures, gives 93. The company page then says «No customer is large: many small ones buy everything» and «costs are 117% of sales... Is that right?», but I saw that only by going back after the result. FIX: Never preselect buyer or supplier: leave «Choose» in red, like the loan, and do not run until it is answered. Read «me compra», «le vendo» and «me paga» as customer. Show the question «costs are 117% of sales, is that right?» before the run.

**B2** · kills · Step 4, Letters to send, «To the supplier, about more time to pay» (Spanish) — It says «Les compramos cerca de $172,000 al mes». That is everything I buy from everybody: 41% of 420,000. Flour, butter and the rest come from different people, and my flour man knows what I buy from him. I would be sending a false figure to the person I am asking a favour of. The page itself says to ask «your three largest suppliers» and to «offer a longer order commitment in return»; the letter does neither. FIX: Write «Les compramos cerca de $[lo que le compra a este proveedor] al mes» as a gap to fill, and add the line that offers something in return.

**B3** · kills · Step 3, first screen, and «In plain words» of step 2 (form figures) — The first danger it shows me, huge and in red, is «One blow leaves it MX$300,000 short. Claim or fine», from a fine of $517,000. Lower down it is headed «the most frequent we found». But in step 2, of every 100 years that ran out, a claim or fine was behind only 3, and «Largest customer leaves» behind 26. Step 3 also says «One this strong: about once in 95 years». I would leave believing that my danger is a fine and not the cafés. «Largest customer goes bust» is hidden under «+ One more». FIX: Open step 3 with what is most often behind the bad years, or with my largest customer. Remove «the most frequent we found», or say of what.

**B4** · hurts · Laptop, step 1, after the AI reads, button «Run this company» — I pressed the big button twice and nothing happened. The message «Choose what the business does.» exists, but it is at the bottom of the left column, out of sight. I thought the page was dead. FIX: Go to the missing field, mark it red and put the message beside the button.

**B5** · hurts · Laptop, step 1, own words, after I corrected the café by hand — I wrote «los demás me pagan de contado». It put «The rest pay 4 days later». In the first wording a red note quotes the whole sentence but says only that it did not know where to put «tercera parte»; in the other two there is no note at all. So the same bakery gives 93 of 100 with «Claim or fine» first by the form, and 91 of 100 with «Harina, mantequilla y lo demás fail» first by my words. FIX: Read «de contado», «al contado» and «en efectivo» as 0 days. List under the text every sentence it did not use.

**B6** · hurts · First screen, against step 1 on the laptop and step 5 — The front promises «the AI fills in the figures, and never writes one of its own». Step 5 says «Of what this page's wrote, 4.2% was wrong and 9.7% the owner never said». In my third wording, with the café left as supplier, it wrote «Cadena de cafeterías and insumos take 47% of every sale» with a solid line, which means I gave it. I never said 47; I said 33 and 41. FIX: Change the promise to «the AI marks your figures; check each one». Do not draw as mine a sum that I did not write.

**B7** · hurts · Step 4, the plan and the letters — My problem is the café chain that pays late. The plan is a bank credit and paying my suppliers later. For «Largest customer pays late» it only says «It is not in the plan because it is worth it in later years and for the same money others do more in this year». There is no «On Monday» for it unless I find and tick another item, and no letter to the café. That is the letter I would send. FIX: Add a third letter, to the largest customer: pay at 30 days, or half on delivery. Put one free «On Monday» line under that fear.

**B8** · hurts · Step 3, «How often, and from where», Largest customer pays late — It says «One this strong: about once in 225 years» and «Fifteen days later or more: about once in 25 years». My customer pays late now. Opening it, the figure comes from «large UK companies» and is marked «measured». For «Largest customer leaves», the one that matters most, the line says only «Always this strong.», with no frequency. FIX: Ask in the form «does it already pay late?». Say on the line itself «from large British companies; yours may be worse». Give the frequency for «leaves» too.

**B9** · hurts · Step 4, «You could spend, the first year MX$3,800» — In big letters 3,800 pesos takes me from 93 to 97. In small letters it is a credit of $164,000, «about $8,840 of interest a year» and MX$98,200 «usually still owed at the end». The fee is the same 3,800 for a credit of $29,100, $164,000 or $194,000, so I do not believe it. The rate is «9% a year» here and 12% in «All its other numbers». It is a price of the United States; I do not expect that rate from my bank. FIX: Big line: «A credit of $164,000: $3,800 to have it plus about $8,840 of interest». Use one rate in both places, and ask me for my bank's rate.

**B10** · hurts · Step 4, «Worth it in later years», and step 3 on the laptop — «Second supplier for the critical input MX$210,000... it would have saved 0 years and lost 9,260 years», filed under «Worth it in later years». I laughed: I can buy flour from another seller without paying 210,000. On the laptop the first blow is that flour and butter «could not deliver for about 4 months», which I do not believe either. FIX: Do not list as «worth it» something that ruins 9,260 of 10,000 years. For common goods use a few days and a cost near zero, or ask.

**B11** · hurts · Steps 1, 2 and 3, Cyberattack — I keep my accounts in a notebook. The page guessed that 50% of my sales stop without computers. It did not put that among «Four things we guessed that matter», and then told me «Cyberattack: 0 days» until the cash ends and «short for 138 days». Zero days with 85,000 in the bank makes no sense to me. FIX: Ask «could you sell a normal day without computers?» before using it, and put it in the list of guesses. Explain or correct the «0 days».

**B12** · hurts · Step 4, the two letters to the bank, in Spanish — The Spanish is clear and natural. I would not send them. They tell my bank «que los dueños dejen de recibir $125,000» and «que a fin de año se deban todavía $55,400 de impuestos», a tax the page guessed. They say «Lo calculamos día por día con un modelo de la empresa y podemos mostrárselo», and I have a notebook. On the laptop there are two letters for the same bank, one for $194,000 and another for $110,000, and it does not say which to send. There is no place for date, telephone or how long I have had the business. FIX: Short version: who I am, what I sell, what the café owes me, how much I ask for and until when. Leave the taxes and the model out, or as an optional sheet. Say «send one of these two».

**B13** · hurts · Step 2, first screen — «Gets through 93 of 100» and beside it, in red, «1 blow is enough to leave it without cash». I do not know if I am well or badly. Below: «30% of the others need no blow: weak sales are enough». Which others? FIX: One sentence that joins them: «Most years you get through. In 7 of 100 you do not, and one bad event is usually enough». Say «of those 7».

**B14** · hurts · Step 1, «Its season» — «We took August as the best month and January as the weakest.» For a bakery in Mexico it is almost the reverse: Rosca de Reyes in January, pan de muerto in autumn. The report uses January 81% and August 120%, and the sales come from «26,785 bars and restaurants of Texas». All the January to April dates depend on this. FIX: Ask for the best and the weakest month in the form, two taps. For a bakery do not take the season of bars.

**B15** · hurts · Step 5, «What is missing» — It says there, in one line, that it leaves out «extra pays». In Mexico the aguinaldo is the law in December, for my 9 people. I would think December is counted, and it is not. FIX: Add a field «extra pay in December», or say it beside the wages field.

**B16** · hurts · Step 5, first screen — «Not tried: large customers, suppliers and credit lines.» Those are my problem and the two things it advised me in step 4. I read it after the letters. Below: «No owner has used it yet, and only AI has reviewed it», and the accountants' score gets 77 against its 76. I respect the honesty, but it comes too late. FIX: Put «this advice has not been tried on real companies» in step 4, above the letters.

**B17** · hurts · Step 5, «Went bankrupt within a year, by the blows it took» — No blow 32.5%, one blow 4.6%, two or more 2.8%. I read that with more blows you go bankrupt less. I had to think a long time to see that it means the blows a company would need to fall. FIX: Title: «Went bankrupt, by how many blows it could take». Labels: «already short», «falls with one», «needs two or more».

**B18** · hurts · Step 3, day by day and «Fill the hole» — Two counts of the same days. «Short, for 36 days in all» and then «from 21 January to 25 March, 63 days». On the laptop, «From 20 February to 22 June, 51 days under zero», and the letter says 122 days. Also «$82,500 missing» and then a loan of $91,000. For how long and how much do I ask? FIX: Keep one count, from the first day short to the day there is money. Say beside the amount «82,500 plus a tenth to be safe».

**B19** · hurts · Step 1, after «See it first» — I gave 41% for flour, butter and the rest. It added «other costs of each sale 5.7%», which is MX$284,520 a year. That is more than what is left to me (MX$199,560). It has dots under it, but it is not in «Four things we guessed that matter», where the machines (MX$95,694) are. FIX: Order that list by pesos and put the 5.7% first, with «does your 41% already include it?».

**B20** · hurts · Step 1, the question under the paragraph — «This answer can move your result by 84 of 100 years. How much sales tax and wage tax have you collected and still owe today?» I do not know it, and it frightens me: 84 of what? I pressed Skip and the result came out as if nothing had happened. I do not know if my 93 is worth anything. FIX: Say «if you owe nothing, write 0» and «we took 0». After Skip, keep that warning beside the result.

**B21** · hurts · Phone, step 4, whole page — The phrase «With the plan, still 1 blow is enough to leave it without cash» does not fit. It is cut at «without», and the whole page slides sideways: I saw «anadería», «hrough» and «he rest of the list». The letters window also runs off the right edge. The page measures 415 wide on a 390 phone. FIX: Put the two phrases one under the other on the phone, as in step 2.

**B22** · hurts · The whole page — Everything is in English. Then, after I wrote in Spanish, two lines appear in Spanish alone in the English page: «Esta respuesta puede mover su resultado 78 puntos» and «¿Cuánto impuesto de ventas y de nómina ya cobró y todavía debe hoy?», with buttons «Answer» and «Skip». In the first reading it asked the limit of my «línea de crédito o sobregiro, si tiene», when I had written that I have none. FIX: Offer Spanish for the whole page, or at least say on the first screen «puede escribir en español; las cartas salen en español». Do not mix languages. Do not ask what I already answered.

**B23** · hurts · Phone tabs and labels — The tab says «Blows». On the laptop the same tab is «What leaves it short», which I understand. Words I do not know: blow, overdraft, dearer, goes bust, premises, claim, bridge, VAT, wage tax, listed companies, Altman score, recourse, default, liability. FIX: Phone tab: «Risks». Use «cost more» for dearer, «closes for good» for goes bust, «short loan» for bridge, «the shop» for premises.

**B24** · hurts · Laptop, step 1, «Change it» — I went back to correct one line, the café. It returned me to the empty start: my text was there, but the trade, sales, currency and loan I had chosen were lost and it had to read again. The first time it then said «It could not run on this computer», one minute after it had run there; «Try again» worked. FIX: «Change it» should open the checked list as I left it. After that error, try again alone once before telling me.

**B25** · hurts · Step 4, «And for what you fear most?» — «For this the list has less weight of the largest customer (from $21,000 a year)». I read it four times and do not understand it. «Getting paid sooner (from $17,000 a year)» here is «Faster collection MX$44,000» in the list below. And it ends «Ask for its price» after giving a price. FIX: Say «sell more to others, so the café weighs less». Use one price, or «from 17,000 to 44,000».

**B26** · scratches · Step 2, «What was behind them, of every 100 that ran out» — I added them as in my notebook: 30+26+20+12+8+7+4+3+3+3+2 = 118, not 100. FIX: One line: «some years have two causes, so it adds to more than 100».

**B27** · scratches · Step 4, under the plan — «436 saved, 15 lost: 421 more» does not say of what. «Pairs of blows that leave it without cash: before 50. With this, 46: 36 of the same and 10 new» I skipped. FIX: «Of 10,000 years, 421 more get through». Move the pairs to a folded note.

**B28** · scratches · Step 5, Listed companies — The heading says 2,353 companies, but the three bars are of 1,941 + 1,030 + 2,596 = 5,567. The Polish ones do add up to 5,818. FIX: If they are years of companies, write it.

**B29** · scratches · Report, page 3 of 3 — The last block, «Its season», prints on top of the foot of the page and is cut at «Aug 120%, Sep». It happens in Letter and in A4. This is the sheet for my accountant. FIX: Move «Its season» to the left column, which is half empty.

**B30** · scratches · Laptop, steps 2, 3 and 4 with my own words — It named my customer with a piece of my sentence: «Cafeterías me compra la tercera parte leaves», «Harina, mantequilla y lo demás dearer». FIX: Cut the name before the verb («cadena de cafeterías»), or use «your largest customer».

**B31** · scratches · Letters window — I wrote everything in Spanish and the letters open in English. When I choose Español it says, in English, «Draft: have somebody who speaks Spanish read it». FIX: Open them in the language of my text, and put that note in the language of the reader.

**B32** · scratches · «Your own words», before the download — The big buttons say «Run my company», but what I need is the small one, «Download it: 309 MB». The error says «Press the button under your words to read them», and no button says read. On the phone it offers the same 309 MB, «on this computer», with no word about mobile data. FIX: Until the model is there, make the main button «Download the reader (309 MB)». On the phone say «use wifi» and recommend the form.

**B33** · scratches · Steps 2 and 3, and the bank letter — The same money is «MX$85,000» in one place and «$85,000 → $280,000» in another. The café owes «$202,000» in step 3 and «$205,000» in the letter. FIX: One sign everywhere. In the letter, use the figure of the screen.

**B34** · scratches · Step 4, under the price — «Prices of the United States and the Netherlands and the United States: ask yours.» With one more item ticked: «the United States and the Netherlands and the United States and the United Kingdom and the United States». FIX: Name each country once.

**B35** · scratches · Phone, short form — I chose Mexico and still had to look for MXN in a list of codes. The grey word «usual» is explained only at the very end of the form. FIX: Fill the currency from the country and write «MXN, Mexican peso». Explain «usual» above the first field.

**B36** · scratches · Phone, after «See it first» — It lands in the middle of the page, with the name of my company cut under the bar. The full stop after «45 days later» falls alone on the next line. FIX: Stop a little higher and keep the stop with its number.

**B37** · scratches · Step 2, folded in «How sure is this figure» — The sentence that moved me most is hidden and in grey: «Its cash today pays 6 days of all its bills, suppliers included», and that the lowest day is 21 April with MX$50,500. FIX: Put those two on the first screen of the result.

Back: Perhaps once, with the form and on the laptop, to see the year when the café pays late. Not through my own words: it told me my bakery was dead when it is not.

On Monday I would do one thing: ask my flour supplier for 30 days instead of 15, with the figure of the letter corrected. I would ask the bank what a credit costs, but I would not send that letter. I would first talk to the café, and the page gives me nothing for that.

Obstacles: - [Notes of the author of the project] were in my system context, including one line on a stress test for companies. I set them aside, opened none of them, and used only what the page shows.
- Instant robot taps (about 4 ms) on a number in the paragraph open and close the field at once. With a finger of 60 to 200 ms it works, so I do not count it as a finding.
- The first laptop visit was in a private-type window. After «Change it» it asked «Go on with the download (106 MB left)» although it had said the model was already there. With a normal saved profile this did not happen.
- «It could not run on this computer» appeared once in eight readings; I do not know why. The other readings took 13 to 21 seconds on this machine, which has a good graphics card and the server beside it. A real visitor will wait longer.
- «Report» opens the print window, which an invisible browser does not show. I made the PDF myself in Letter and A4 to see the sheets.
- My browser is closed and I deleted its temporary profile. Photos and scripts are in [the workshop of the project]

Left out: - Not opened: «A file», «See a recorded reading», the «Code» link (outside the allowed address), the three folded parts at the end of step 5, and «Evidence and sources» beyond its first screen.
- Not tried: pasting twelve months of sales, changing how often a blow comes, the switch «There can be a year like 2020», and downloading the AI on the phone.
- With one press of «Report» the page asked to print twice in my test. It may be only my test, because I had replaced the print window; check it by hand in a normal Chrome.
- What I say about Mexico (aguinaldo, the season of a bakery) is what I know as the baker. I did not look it up.

## A bank's loan officer (6 kills, 23 hurts, 14 scratches)

First: Written on the first photo, before pressing anything: a calculator for owners of small companies. You give monthly sales, bills, cash and overdraft, and it plays the coming year many times to see how often the money runs out. It looks sober, not like an advert, and the title «Would your company get through a bad year?» is clear. The sentence with underlined figures reads like a client talking, which I like. As a lender I went straight to «What is left €11,760» on €2,593,200 of sales: a very thin company. I also noticed at once that the line «One normal year» goes down while the text says the bank balance goes up.

Is: A cash stress test. It takes the ordinary month of a company (who buys, days of payment, purchases, wages, loan, overdraft), moves the cash day by day, repeats the year 10,000 times with other sales and bad events, and finds which one or two events empty the account and on what day. Then it proposes something to ask for, writes letters to banks, suppliers and customers, and prints a three-page report.

My pencil against the page:
- HAULAGE, normal year: I end with about €146,000 usable; the page has €115,036 in the bank plus €30,000 of overdraft, so it agrees.
- HAULAGE, sales down 34% and fuel dearer: I get the first unpaid payday on 29 June, about €8,400 short (page €9,450). My worst day is about €72,300, or about €81,600 once the €7,830 of unpaid tax and the overdraft interest are added (page €81,200). It agrees.
- CLEANING, bad year: it agrees only if the £60,000 already drawn is paid back before 30 January, which the page never says (finding 10).

Good, said once: the arithmetic of the haulage year is right. Editing a figure inside the sentence and seeing the year change is excellent. «A hole in the year, not a loss» is exactly how a banker thinks of a seasonal client. Step 5 is unusually honest («No owner has used it yet, and only AI has reviewed it»).

**L1** · kills · Haulage, step 4, letter «To the bank, about an overdraft», against step 3 with the plan — The letter asks to go from €30,000 to €206,000, and its whole reason is one year: the largest customer leaves and sales fall 34%, «about €165,000 would be missing». I opened that same pair in step 3 with the plan on. The page says «Even with the plan, it is €67,200 short, and it does not recover this year» and «Runs out of cash, 27 October». So the client asks me for €206,000 for the very year in which the page knows I would lose it. The letter only hints at it: «in the hard years... in which the line is enough». FIX: Justify the amount only with a year that the amount really closes, and say what is left on its worst day. If no such year exists, do not write the letter. Add a test: the pair named in the letter must get through with the plan.

**L2** · kills · Step 1, «What a normal year leaves» / «Your normal year», the line under «What is left» — The sentence «It differs a little from the sum because some invoices and bills are paid in another month» is false in several cases. Cleaning: left £65,220, but bank £70,000 to £77,615, a gap of £57,605 (the £60,000 of overdraft paid back). My holiday park: left −£88,824, but bank £48,000 to £50,378. After I corrected it: left −£30,564, bank «£76,370 a year later», beside a big red «cash runs out on 20 Feb». The real reasons are overdraft paid back or drawn, owner not paid, machines not bought and tax owed. An accountant stops here, on the first screen. FIX: Replace the sentence with the real bridge: left in the year, minus overdraft paid back, plus pay and machines not made, plus or minus invoices in transit, equals change in the bank. If the year needed cuts, say so on this line.

**L3** · kills · Haulage, step 4, «See the year of step 3 with this plan» — In huge letters: «That same year, with the plan, it gets through». The chart says «Overdraft used up» at the end of November and «Lowest point: €0», and the line is still at zero on 31 December. The company has used all €206,000, has nothing left and has January's wages to pay. To a lender that is a default that the calendar hides. The page's own note in step 2 says of the same year «a bridge does not mend that». FIX: Do not say «gets through» when the year ends at zero with the line fully used. Say «It reaches 31 December with €0 left and €206,000 owed: it only delays the problem», and do not count such years as saved, or count them apart.

**L4** · kills · Letter to the bank and the three-page report — The letters of the two examples say «We have worked this out day by day on a model of the company». Only step 5 and the evidence page admit «It leaves out the quarterly payment of VAT and wage taxes». Neither the letter nor the report says it, not even under «What was supposed» or «How far to trust it». For the cleaning company, UK VAT at 20% on £220,700 a month is about £132,000 a quarter, twice the £63,100 hole that the page dates to the day. I would have believed VAT was inside. FIX: Put one line in the letter and on page 1 of the report: «Sales are without VAT; the quarterly VAT and wage-tax payments are not in these dates». Better, include them.

**L5** · kills · My own company: a timber-frame maker that grows too fast, step 1, «Paste your last twelve months of sales» — I pasted twelve rising months, 68,000 up to 135,000. The page took the growth as «Its season: yours», so next January sells 75% of a normal month. It shows usable cash jumping to about £110,000 in February and says «Gets through 93 of 100». By hand, if that growth goes on at 6% a month, I get about £15,000 left in February and March, because customers pay at 45 to 60 days. It is the client a bank sees every week, and the answer is the opposite of the danger. It also did not mention that my months add up to £1,178,000 while it uses £1,620,000. FIX: If the pasted months rise steadily, ask «Are you growing, or is this your season?». If growing, carry the trend forward. If that is not possible, say «this page does not simulate growth». Warn when the total does not match the normal month times twelve.

**L6** · kills · Letters to the bank, all three that I got — They leave out debts that the page knows. Haulage: «Today we have an overdraft of €30,000», with nothing about the loan of €6,500 a month with 34 months left. Cleaning, to a NEW bank: «the bank that gives us our overdraft today», without saying £160,000, of which £60,000 is drawn. Holiday park: nothing about the £40,000 overdraft or the loan of £6,200 a month for 60 months. I would believe that there is no other debt. When I find it, the client looks as if he hid it. FIX: Add a fixed paragraph: «We owe today: overdraft X of Y, loan Z a month, N months left», or stop the letter until the owner confirms it.

**L7** · hurts · Haulage, letter to the client's own bank — It harms the sender. It says «We would not recover before the end of the year», owners unpaid and tax unpaid, but not one good figure: not «95 of 100», nor sales of €2,593,200, nor €105,000 in the bank, nor the profit, nor how unlikely that year is. An overdraft can be called back; a letter like this gets the client reviewed. The letter to the customer has a red «Think twice before you send this one». This one has none. FIX: Open with sales, profit, cash, years as a client and «today it gets through 95 of 100». Give the chance of the bad year. Add a warning: «Your bank can also use this letter to review the overdraft you have. Show it to your accountant first».

**L8** · hurts · Haulage, letter and report sent together — They tell two different worst years. Letter: supermarket leaves and sales fall, €22,700 missing on 29 June, €165,000 at worst. Report as printed on a first visit: sales fall and dearer fuel, €9,450 and €81,200. After I clicked the letter's pair in step 3, the same report had €81,200 on page 1 («The story on the screen») and €165,000 on page 2. FIX: One story for letter and report, and page 1 and page 2 always from the same pair.

**L9** · hurts · Cleaning and holiday park, bad year and bridge letters — The company goes on owing the taxman with money in the bank. Cleaning: «it ends the year with £112,000», «£19,100 of tax is still owed», and the owner still unpaid. Holiday park: £133,577 in the bank and «£17,000 of tax still owed at the end of the year». Both sentences go into the letter. I would ask why they do not pay their tax. FIX: When cash is back, pay the tax first and then the owner. If the model cannot do it, do not write the unpaid tax in the letter when the balance covers it.

**L10** · hurts · Cleaning, step 3, «30 January: first payday it cannot pay in full, £45,900 missing» — I cannot get that with the figures shown. £70,000 in the bank, plus the collections of January without the hospital, less the £200,000 of bills, leaves about £13,800. I only reach £45,900 if the £60,000 of overdraft was already paid back, but the page says «What is owed is due in 60 days», that is, mid-March. It is also odd to hold £70,000 and at the same time use £60,000 of an overdraft at 8.5%. FIX: Write the missing step: «the company uses its spare cash to pay the overdraft down, so when the bank cancels it the £60,000 is already gone». Or give the example one net position.

**L11** · hurts · Cleaning, letter «To another bank, about a bridge» — «It would be for 123 days, from 30 January to 2 June». Those are the dates of an imagined year in which the hospital pays late and the bank cancels. Today is 23 December. Read cold, it says «in five weeks we cannot pay». No new bank opens an account and lends in five weeks, and the reason given («our bank cancelled our overdraft») sounds like news. FIX: «For about four months, if it were ever needed», with no calendar dates, and «this has not happened» in the first paragraph.

**L12** · hurts · Haulage, step 3, «With steady sales, no single blow is enough», and the two broken lines of the chart — True only because the owner stops his pay, buys no trucks, leaves tax unpaid and lets people go. By hand, without those cuts, the fall in sales alone fails on 29 June (about €18,000 short) and fuel alone at the end of October (about €9,000 short). It also gives a line that made me smile: the year with only dearer fuel ends at about €143,000, above the normal year at about €127,000. FIX: Say in the headline or beside the line: «no single blow is enough, if costs are cut in time», and label the line «with the owner unpaid and no trucks bought».

**L13** · hurts · Haulage, step 1 and step 2, the line «One normal year» — The text says «In the bank: €105,000 today, €115,036 a year later», €10,000 up. The only line on the chart starts at about €136,000 and ends at about €127,000, €9,000 down. Cleaning gives three answers: +£65,220 left, +£7,615 in the bank, about +£34,000 on the chart. I did not know which one to believe. FIX: Subtract the bills waiting to be paid on the first day too, or add one line: «the line ends lower because on 31 December there are X of bills waiting».

**L14** · hurts · Step 3, haulage, text above the triangle — «cash ends after 209 days; it does not recover this year. Both came in 466 of 10,000 years». I read that this disaster comes in almost 5 years of 100. Lower down each one, this strong, is «about once in 40 years» and «about once in 50 years», so both at that size is about 1 in 2,000. The report says it well: «Both came, of any size, in 466... 122 of those ran out of cash». FIX: Copy the sentence of the report to the screen.

**L15** · hurts · Step 3 with «With the plan of €1,100», pair sales fall and supermarket leaves — The square says 179 and the text «cash ends after 179 days». The chart beside it says «Runs out of cash, 27 October», which is day 300. The square keeps the figure of today, without the plan. FIX: Recalculate the days in the squares and in the text for the plan.

**L16** · hurts · Haulage, step 4, size of the line (€206,000) — The note says it is «80% of what customers owe». By hand: €257,000 owed, 80% is €206,000. But the letter's year loses the supermarket, which is half of that debt, and a third of sales. What is owed falls to about €85,000 and a lender on invoices would leave about €68,000. The headline calls it an «overdraft» and the plan does not say that the limit shrinks with the invoices. FIX: Say what kind of credit it is. If it is against invoices, let the limit fall with them. If it is an overdraft, justify it by what the company can repay: €11,760 is left in a year against €153,000 owed.

**L17** · hurts · Holiday park (first version), step 3, «A longer loan» — In the same box: «it is not enough by itself: the payments are £6,200 a month and £7,470 is missing», and right below in green «Enough by itself: cash lasts three years.» FIX: Only one of the two lines can stay. If they mean two things (the monthly gap and three years of cash), say it.

**L18** · hurts · Holiday park, steps 2 and 3 — «Every month about £2,610 more goes out than comes in» and «Missing every month −£2,608». For a seasonal company that is false: by my sums January loses about £50,000 and August makes about £100,000. It is an average. FIX: «On average over the year», and for a seasonal company show the worst and the best month.

**L19** · hurts · Short form, «Days the others take to pay you» — The note says «If customers pay you before, write the days with a minus». I wrote −20, as any hotel or school would, and got a red «From 0 to 365.» It only accepts the minus in the field of the largest customer. FIX: Accept the minus in both fields, or say which one takes it.

**L20** · hurts · First screen against step 5 — First screen: «the AI fills in the figures, and never writes one of its own». Step 5: «4.2% was wrong and 9.7% the owner never said». On the download screen: «About 1 in 7 of the lines it wrote did not match what the owner had said». The first promise is not what I understand from the other two. FIX: On the first screen: «the AI marks the figures in your words; you check each one before it is used».

**L21** · hurts · Step 5, bars «Went bankrupt within a year, by the blows it took» — «No blow 32.5%, One blow 4.6%, Two or more 2.8%». I read it backwards: the companies that suffered no blow go bankrupt most. It means the companies that run out without needing any blow. FIX: Title «by how many blows it needed to run out», and first bar «Runs out with no blow».

**L22** · hurts · Short form, seasonal company — The form never asks for the season; the page guesses it and only shows it afterwards, at the bottom of the column. It has one figure for wages, so my park pays £31,000 in January and in August. No seasonal business does that, and it makes the winter hole look deeper than it is. FIX: Ask in the form «Is there a high season? Which months?» and allow wages for high and low season, or say «wages are taken equal every month».

**L23** · hurts · Holiday park (profitable version), step 4 — It finds the right answer, a bridge of £33,000 from 20 February to 26 May, but it leads with «Then, to pay every year £15,100» and «Gets through 26 of 100». Small print: «The years below do not count the bridge». I never saw how many years it gets through WITH the bridge. The £15,100 is made of longer supplier terms at £13,000 a year for £16,300 that «stays with you once», and invoice finance for a park where 92% of sales are paid at once. FIX: Count the bridge and show that figure first. Do not propose a measure that costs 80% of the money it frees, nor invoice finance when almost nothing is sold on credit.

**L24** · hurts · Report, as something to put in a credit file — What a lender opens first is missing: a month-by-month table of money in and out, the balance of the loan, the total owed, how many times earnings cover the debt payments, the date of the accounts that the figures come from and who prepared it. «The company», on page 1, lists sales, profit and cash, but not the overdraft or the loan. They are only in the long list of page 3. FIX: Add a twelve-month cash table (normal year and bad year) and a «What it owes» line on page 1.

**L25** · hurts · Report, page 1 against page 3 — Haulage: «Earned before tax €94,018» on page 1 and «What is left €11,760» on page 3, with nothing that joins them (tax and loan capital). In the cleaning company they do not even join: £65,220 left plus £20,844 of tax is £86,064, and page 1 says £83,359. FIX: One line: «€94,018 earned, less tax, less loan capital, leaves €11,760», and check the cleaning company.

**L26** · hurts · Holiday park, step 3, «A longer loan» — «Ask the bank to spread the £372,000 you still owe over 104 months: the payment goes from £6,200 to £3,590». £372,000 is 60 payments of £6,200, interest included; it is not what is owed. And 44 more months appear to cost no interest. If a client repeats this at my desk he looks bad. FIX: «The payments you have left add up to £372,000», ask for the balance, and say that a longer loan costs more interest.

**L27** · hurts · Every date of the bad years and of the letters — The bills fall every 30 days, not at the end of the month: 30 January, 1 March, 29 June, 29 July, 27 October, 26 December. In my company they fell on 20 February, 22 March and 21 April, because I opened the page on 23 December. Nobody asked me which day I pay wages, and the letter then states «on 20 February» as a fact. FIX: Ask for the payday, or use month ends, and write «around the end of February» in the letters.

**L28** · hurts · Haulage, step 4, headline — «You could spend, the first year €1,100» is the big figure. What is being decided is €176,000 of new debt, with €153,000 still owed at the end, to go from 95 to 97 years of 100. The €1,100 comes from prices of the United States, for a company in Cork. FIX: Make «€176,000 more credit» the headline and leave the €1,100 as its yearly fee.

**L29** · hurts · Holiday park, letters to the supplier — «We buy about £16,600 a month from you» is ALL that the company buys (18% of sales). The plan itself says «Ask your three largest suppliers». Sent to one supplier, the sentence is false. FIX: Leave a blank to fill in («about ____ a month from you»), or ask how many suppliers share it.

**L30** · scratches · Haulage, step 4 — The same insurance has two prices in one column: «credit insurance (from €9,100 a year)» under «Supermarket goes bust», and «Trade credit insurance €26,000» in the list. FIX: One price, or say what each one covers.

**L31** · scratches · Step 1, yearly table — The figures look exact but do not multiply. 37% of €2,593,200 is €959,484, and the page says €958,800. Cleaning: (175,000 + 2,650 + 12,500) × 12 = £2,281,800, and the page says £2,281,200. FIX: Do not round the month before multiplying, or show thousands.

**L32** · scratches · Haulage, step 3, 29 July — «Wages, rent and the other bills of the month, with the loan, the owner and taxes, come to €73,800», when just above «The owner takes nothing» and «tax is left unpaid». And €73,800 is also the drop in sales a month, so I thought it was a mistake. FIX: After the cuts, name only what is still paid.

**L33** · scratches · Haulage, step 3, and letters — «€81,200 is missing» and «€7,830 of tax is still owed»: it does not say whether the tax is inside or on top. By my sums it is inside. FIX: «€81,200, tax included».

**L34** · scratches · Loose sentences in steps 2, 3 and 4 — «Yes: both are read off the same real stretches of sales.» answers a question that is not there. «The marks «no blow» and «no two blows» do not count on it»: I saw no such marks. «It gets through 0 years of 100. More than half of the others need no blow», when it is all of them. «Costs were cut on 22 March...» appears twice in a row. FIX: Remove or rewrite each one.

**L35** · scratches · Report — On paper it says «The story on the screen», «The plan on the screen», «No plan was chosen on the screen», and it speaks to «you», «For the owner and the accountant», while the letters of the two examples offer it to the bank: «we can show it to you». FIX: Take «on the screen» out, and give a version for the bank or say that it is not for the bank.

**L36** · scratches · Evidence page — Working leftovers in the text: «scripts/say.py: >», «../private-companies/RESULTS.md», «notas.md», «usually 1 days», «usually 3650 days». FIX: Clean them or turn them into links.

**L37** · scratches · Short form and letters — I chose United Kingdom and the currency stayed on «Choose», and the button stopped me. After reading one letter in Español, the letters of the next company opened in Spanish. FIX: Fill in the currency from the country, and start each company's letters in the language of the page.

**L38** · scratches · «Whose sales these are» and step 5 — What made me smile: the sales of an Irish haulier move like «33 listed carriers of Taiwan and 547 car services of New York», and seven of every ten stretches are «the drinks of bars and restaurants of Texas». It is honest, but in a report for a lender it reads badly without the reason. FIX: Add the reason beside it, already on the evidence page: the Texas set gave 7.4% on companies of Taiwan where the real figure was 7.6%.

**L39** · scratches · All the letters — «Dear Sir or Madam» to one's own bank, with no date, no name or post of who signs, no company or account number, no telephone. I could not file it. FIX: Leave marked blanks for these, and block nothing.

**L40** · scratches · Step 5 and evidence, counts — «2,353 of the United States», but its three bars add up to 5,567 (1,941 + 1,030 + 2,596). Only the evidence page explains that they are yearly reports. Also «5.4%» and «5.1%» for simulated years that lose over 30%, and «400 stretches» in step 2 against «1,000 real stretches» in step 3. FIX: Write «5,567 yearly reports» under the bars, and one line for each of the other two.

**L41** · scratches · Haulage, step 4, «General liability insurance» — «You already have it: it is counted in the company as it is.» Nothing in the company says so. FIX: «We suppose that you have it: check».

**L42** · scratches · Haulage example, step 1 — 18 people and €49,500 of wages a month is under €3,000 each. It looks low to me for a firm of lorry drivers in Ireland, and a lender looks at that before anything else. FIX: Raise the wages of the example or say that some are part-time.

**L43** · scratches · Top bar, «Report», after «Run 10,000 years» — With the result already on screen, «Report» was still grey for some seconds more (about 10 seconds in all for the cleaning company, over 15 in another visit), with no reason shown. FIX: A short «preparing the report» beside it.

Back: As a lender I would read a report from this page as a good first conversation, not as evidence. I would come back for the figures of page 3 and the day-by-day bad year, because the haulage sums hold.

Would I grant what the letters ask?
- HAULAGE, €206,000: no. It is 17 times what the company keeps in a year (€11,760), it leaves €153,000 owed with no way to repay, and the page itself shows that it does not save the year in the letter. I would talk about finance against invoices, with the accounts in front of me.
- CLEANING, £70,000 from a new bank: no, not with that letter. I would ask for the overdraft agreement and the list of what customers owe.
- HOLIDAY PARK, £33,000 for the winter: yes in principle. It is the right question, with a hole, a date and a way out. That letter only needs the good year-end figure and the debts.

I would tell clients to use the page with their accountant and NOT to send its letters as they are. If findings 1 to 6 are corrected, I would recommend it.

Obstacles: System messages and automatic notes loaded in my session mention this project and its owner. I set them aside: I opened none of those files and used nothing from them. The evidence page itself lists earlier AI reviews; I read that table but not the reviews.

My sums use the figures on the screen and in the report (season included) and my own supposition of bills paid on the 29th or 30th. They match the page to about €1,000 in the normal haulage year. The growing-company sum (6% a month, wages following half of the growth) is mine, as an order of size.

The sentences «January loses about £50,000 and August makes about £100,000» are also my sums, not figures of the page. In one visit a single press of «Report» seemed to call the printer twice; it did not happen again in a fresh visit, so I do not list it. The browser was headless and muted, and I closed it by its own handle.

Left out: - I did not download the AI that reads your own words (309 MB); I only saw its recorded reading. I did not try «A file» either.
- I did not run the other four examples (restaurant, lamp importer, bookshop, water laboratory), nor the switches «There can be a year like 2020» and «A customer that leaves is half replaced».
- I did not open «The whole report» sections of the evidence, any outside source or the code, nor a phone size.
- I read the Spanish letter only for the cleaning company; it says the same as the English one.
- I opened every photo, some of them joined in strips or reduced sheets.
- Photos, the three reports in PDF and my sums (hand.py, hand2.py, hand3.py) are in [the workshop of the project]
