// Made-up samples for the Lab, written the way real files would be. Visitors never upload anything.
window.LAB_SAMPLES = {
  // Learn rows train the network and Test rows are kept back. Other rows fit none of the causes.
  reports: { file: "helpdesk-sample.csv", csv: `Use,Cause,Report,Fix
Learn,Weak Wi-Fi signal,"The video call freezes in the back room but works next to the router.","Move closer to the router, or place a second access point in the far room."
Learn,Printer offline,"The printer shows offline and my document stays in the queue.","Turn the printer off and on, then check that it is on the same network as the computer."
Learn,Disk full,"I can't save the file. It says there is not enough space.","Empty the trash and the downloads folder, then move large videos to another drive."
Learn,Password expired,"Sign in fails today. It says my password has expired.","Choose a new password on the sign-in page, then update it on every phone and tablet too."
Learn,Worn-out battery,"The laptop turns off after twenty minutes without the charger.","Have the battery replaced. Until then, keep the charger plugged in."
Learn,Weak Wi-Fi signal,"Wi-Fi shows one bar in the garage and pages load slowly.",
Learn,Printer offline,"Nothing prints. The queue says three documents are waiting.",
Learn,Disk full,"The drive is full and the update won't install.",
Learn,Password expired,"I can't log in after the holidays. The account wants a new password.",
Learn,Worn-out battery,"Battery drops from 80 percent to 10 percent within minutes.",
Learn,Weak Wi-Fi signal,"The laptop loses the wireless network whenever I walk upstairs.",
Learn,Printer offline,"The printer was moved to another desk and now shows as offline.",
Learn,Disk full,"Low disk space warning every morning, and saving fails.",
Learn,Password expired,"Mail keeps asking for my password since I changed it.",
Learn,Worn-out battery,"It only runs while the charger is plugged in.",
Learn,Weak Wi-Fi signal,"Signal drops in the kitchen. Close to the router everything is fast.",
Learn,Printer offline,"I press print and no paper comes out. The status is offline.",
Learn,Disk full,"The download stops halfway because no space is left on the drive.",
Learn,Password expired,"The login page says the password is too old and must be changed.",
Learn,Worn-out battery,"The battery is empty after a short meeting, although it was full.",
Learn,Weak Wi-Fi signal,"Wireless is slow in the far bedroom and the call keeps dropping.",
Learn,Printer offline,"Every document is stuck in the print queue since lunch.",
Learn,Disk full,"Photos won't copy. The message says the disk is full.",
Learn,Password expired,"My password worked yesterday and is refused today.",
Learn,Worn-out battery,"My laptop shuts down as soon as I unplug it.",
Learn,Weak Wi-Fi signal,"My phone and laptop both lose Wi-Fi at the end of the hall.",
Learn,Printer offline,"The office printer is offline for everyone, but its lights are on.",
Learn,Disk full,"There is a red bar under the drive and only 200 MB free.",
Learn,Password expired,"After three tries the account is locked and I can't sign in.",
Learn,Worn-out battery,"Charging takes all night and the battery lasts half an hour.",
Learn,Weak Wi-Fi signal,"Only one bar of signal in the meeting room, and the video freezes.",
Learn,Printer offline,"My print job disappears and the printer never starts.",
Learn,Disk full,"The update needs more free space than the disk has.",
Learn,Password expired,"The phone still uses the old password, so mail won't sign in.",
Learn,Worn-out battery,"The battery icon jumps from half full to empty and it turns off.",
Learn,Weak Wi-Fi signal,"The connection is fast by the router and slow behind the thick wall.",
Learn,Printer offline,"The label printer stopped. Its queue is full of waiting jobs.",
Learn,Disk full,"Saving a large video fails with not enough space.",
Learn,Password expired,"I got a message that my password expires, and now login fails.",
Learn,Worn-out battery,"Unplugged, the laptop lasts one short call and then shuts down.",
Learn,Weak Wi-Fi signal,"Streaming stops in the garden. The wireless signal is too weak there.",
Learn,Printer offline,"After the new router arrived, the printer is offline and nothing prints.",
Learn,Disk full,"My downloads folder is huge and the drive has no space left.",
Learn,Password expired,"Sign in is refused on every device. The password expired last night.",
Learn,Worn-out battery,"The charger light is on, but the battery stays at 5 percent.",
Learn,Weak Wi-Fi signal,"Pages load slowly upstairs, and the Wi-Fi icon shows one bar.",
Learn,Printer offline,"The document prints from my phone, but the laptop says the printer is offline.",
Learn,Disk full,"The backup stopped because the disk is full.",
Learn,Password expired,"The account asks me to choose a new password at every login.",
Learn,Worn-out battery,"This old laptop needs the charger all day now.",
Test,Weak Wi-Fi signal,"The call drops in the far room, but next to the router it is fast.",
Test,Printer offline,"The queue is full and the printer says offline.",
Test,Disk full,"Saving fails. There is no space left on the disk.",
Test,Password expired,"Login is refused and it says the password has expired.",
Test,Worn-out battery,"The laptop shuts down when I unplug the charger.",
Test,Weak Wi-Fi signal,"Wi-Fi keeps dropping upstairs. The icon shows one bar.",
Test,Printer offline,"No paper comes out when I print a document.",
Test,Disk full,"The update won't install because the drive is full.",
Test,Password expired,"I can't sign in to my account since yesterday.",
Test,Worn-out battery,"The battery drops to 10 percent after one short meeting.",
Test,Weak Wi-Fi signal,"Video freezes in the garage because the wireless signal is weak.",
Test,Printer offline,"Our printer shows offline since it was moved.",
Test,Disk full,"A warning says low disk space when I copy photos.",
Test,Password expired,"Mail asks for the old password again and again.",
Test,Worn-out battery,"It turns off within minutes unless it is plugged in.",
Other,,"Coffee was spilled on the keyboard and some letters no longer type.",
Other,,"The second monitor has a green line down the middle.",
Other,,"The webcam picture is upside down.",
` },
  // One sentence per line. Every sixth one is kept back as a test.
  text: { file: "kitchen-sample.txt", text: `the waiter asks the baker for the bread.
if the customer is ready, the waiter brings the bill.
the customer pays the waiter.
the baker cleans the table.
if the bread is ready, the baker opens the oven.
the pan is hot.
if the soup is cold, the cook puts the soup on the stove.
the bill is on the table.
if the table is ready, the waiter brings the bread.
in the morning, the cook opens the kitchen.
the baker mixes the flour and the water.
the bread is on the table.
the baker puts the bread in the oven.
the onions are in the pan.
in the evening, the cook cleans the pan.
the baker brings the bread to the cook.
the soup is on the table.
the waiter pays the baker for the bread.
the customer asks the waiter for the bill.
the soup is on the stove.
if the pan is hot, the cook puts the onions in the pan.
the cook cleans the pan.
the waiter brings the bill to the customer.
the baker brings the bread to the waiter.
the waiter brings the soup to the customer.
the table is ready.
the bread is in the oven.
the baker sells the bread to the customer.
if the soup is ready, the waiter brings the soup.
the waiter tastes the soup.
in the evening, the baker cleans the oven.
the baker opens the oven.
the dough is in the bowl.
the oven is hot.
in the evening, the waiter cleans the table.
the cook adds salt to the soup.
the baker cuts the bread.
the cook brings the soup to the waiter.
the customer tastes the soup.
the cook tastes the soup.
the customer asks the baker for the bread.
the soup is ready.
the bread is ready.
the waiter cleans the table.
the customer asks the waiter for the soup.
the waiter asks the cook for the soup.
the soup is cold.
the cook pays the baker for the bread.
the cook cuts the onions.
the baker puts the dough in the bowl.
the cook puts the onions in the pan.
the cook puts the soup on the stove.
if the oven is hot, the baker puts the bread in the oven.
the cook opens the kitchen.
in the morning, the baker opens the oven.
the waiter brings the bread to the table.
the customer pays the bill.
the customer eats the bread.
` }
};
