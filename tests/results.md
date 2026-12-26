# Evaluation results

Date: 2026-12-26. LLM: `gemini-3.5-flash-lite` (also the grader). Questions: 45 (37 in notes, 8 outside). Notes: cs-notes.pdf.

## Search: Recall@k (correct page in the top-k chunks)

| Chunk size/overlap | top-1 | top-3 | top-5 |
|---|---|---|---|
| 400/75 | 97% | 100% | 100% |
| 800/150 | 97% | 100% | 100% |
| 1200/200 | 89% | 100% | 100% |

## Answers

| Setup | Answer correct | Correct page cited | Correct refusal (outside) | False refusal |
|---|---|---|---|---|
| 400/75, top-3 | 95% | 95% | 100% | 5% |
| 800/150, top-3 | 95% | 95% | 100% | 5% |

"Answer correct" and "Correct page cited" are out of 37 in-notes questions. "Correct refusal" is out of 8 outside questions.

## Search misses at baseline (800/150, top-3)

| Question | Expected page | Pages found |
|---|---|---|
| none | | |

## Every answer: 400/75, top-3

The grader is an LLM, so check some of these verdicts by hand.

| Question | Expected page | Cited pages | Verdict | Answer |
|---|---|---|---|---|
| What is a partial dependency? | 3 | 3 | correct | A partial dependency is when a non-key column depends on only part of a composite primary key. (cs-notes.pdf, page 3) |
| What is the difference between DELETE and TRUNCATE? | 4 | 4 | correct | Based on the notes, DELETE removes selected rows and can be rolled back, whereas TRUNCATE removes all rows quickly and cannot use a WHERE cl |
| How is a weak entity drawn in an ER diagram? | 2 | 2 | correct | A weak entity is drawn as a double rectangle. (cs-notes.pdf, page 2) |
| What are the three levels of the three-schema architecture? | 1 | 1 | correct | The three levels of the three-schema architecture are the internal level, the conceptual level, and the external level (cs-notes.pdf, page 1 |
| What are the four necessary conditions for deadlock in an operating system? | 10 | 10 | correct | The four necessary conditions (Coffman conditions) for a deadlock in an operating system are: 1. Mutual exclusion 2. Hold and wait 3. No pre |
| What is thrashing? | 11 | 11 | correct | Thrashing happens when a process spends more time swapping pages in and out than executing, because it does not have enough frames. (cs-note |
| What is a race condition? | 9 | 9 | correct | A race condition happens when two or more processes access shared data at the same time and the final result depends on the order in which t |
| What does the Process Control Block store? | 7 | 7 | correct | The Process Control Block (PCB) stores everything the OS knows about a process: process ID, process state, program counter, CPU registers, s |
| What is the three-way handshake in TCP? | 15 | 15 | correct | TCP sets up a connection with a three-way handshake: the client sends SYN, the server replies with SYN-ACK, and the client sends ACK. (cs-no |
| What does ARP do? | 14 | 14 | correct | ARP (Address Resolution Protocol) finds the MAC address for a known IP address on the local network. (cs-notes.pdf, page 14) |
| What is the balance factor of an AVL tree? | 18 | 18 | correct | The balance factor of a node is the height of its left subtree minus the height of its right subtree, and it must be -1, 0 or 1 for every no |
| What is the load factor in hashing? | 20 | 20 | correct | The load factor is the number of stored keys divided by the table size. (cs-notes.pdf, page 20) |
| Who proposed the ER model? | 2 | 2 | correct | The ER model was proposed by Peter Chen in 1976. (cs-notes.pdf, page 2) |
| Which port does DNS use? | 16 | 16 | correct | DNS uses port 53 (cs-notes.pdf, page 16) |
| How many bits are in an IPv6 address? | 14 | 14 | correct | An IPv6 address is 128 bits long (cs-notes.pdf, page 14). |
| What is the worst-case time complexity of quick sort? | 19 | 19 | correct | The worst-case time complexity of quick sort is $O(n^2)$ (cs-notes.pdf, page 19). |
| How many layers does the OSI model have? | 12 | 12 | correct | The OSI model has seven layers. (cs-notes.pdf, page 12) |
| Which page replacement algorithm suffers from Belady's anomaly? | 11 | 11 | correct | FIFO suffers from Belady’s anomaly ([cs-notes.pdf, page 11]). |
| Which algorithm is used for deadlock avoidance? | 10 | 10 | correct | Deadlock avoidance uses the Banker’s algorithm. (cs-notes.pdf, page 10) |
| How many usable hosts are in a /24 network? | 14 | 14 | correct | A /24 network has 254 addresses that can be given to hosts. ([cs-notes.pdf, page 14]) |
| How is deadlock detected in a database? | 5 | 5 | correct | Based on the notes, a deadlock can be detected with a wait-for graph, where a cycle in the graph means a deadlock. (cs-notes.pdf, page 5) |
| How is deadlock detected in an operating system? | 10 | 10 | correct | Deadlock detection uses a resource allocation graph. With a single instance of each resource, a cycle in the graph means a deadlock. With mu |
| Which data structure does BFS use? | 20 | 20 | correct | Breadth First Search (BFS) uses a queue (cs-notes.pdf, page 20). |
| Which routing protocol uses Dijkstra's algorithm? | 14 | 14 | correct | OSPF is a link state protocol that uses Dijkstra’s algorithm (cs-notes.pdf, page 14). |
| What is the difference between flow control and congestion control? | 15 | 15 | correct | Based on the provided notes, flow control stops a fast sender from overflowing a slow receiver, while congestion control stops senders from  |
| What is the difference between internal and external fragmentation? | 11 | 11 | correct | Based on the provided notes, internal fragmentation is wasted space inside an allocated block (for example, in the last page of a process),  |
| Why do we split a big table into smaller tables? | 3 | - | WRONG (false refusal) | Notes mein nahi mila |
| What happens when the CPU switches from one process to another? | 7 | 7 | correct | When the CPU moves from one process to another, a context switch happens. The OS saves the state of the current process in its PCB and loads |
| How does a computer get an IP address automatically when it joins a network? | 16 | 16 | correct | A computer gets an IP address automatically when it joins a network using DHCP (Dynamic Host Configuration Protocol), which works in four st |
| Which sorting algorithm works best on an almost sorted list? | 19 | - | WRONG (false refusal) | Notes mein nahi mila |
| Which traversal of a binary search tree gives the values in sorted order? | 18 | 18 | correct | Inorder traversal of a BST gives the values in sorted order. (cs-notes.pdf, page 18) |
| How can a low priority process be stopped from waiting forever? | 8 | 8 | correct | A low priority process can be stopped from waiting forever by using aging, which slowly increases the priority of processes that have waited |
| ACID mein D ka matlab kya hai? | 5 | 5 | correct | ACID mein Durability ka matlab hai ki committed changes system crash ke baad bhi survive karte hain. (cs-notes.pdf, page 5) |
| Round Robin scheduling mein time quantum kya hota hai? | 8 | 8 | correct | Round Robin (RR) scheduling mein, har process ko ek fixed time quantum (jaise ki 4 ms) diya jata hai, aur uske baad process ko ready queue k |
| Stack aur queue mein kya fark hai? | 17 | 17 | correct | Notes ke mutabiq, stack aur queue mein mukhya antar (main difference) yeh hai ki stack sabse haal hi mein joda gaya (most recently added) el |
| Binary search ke liye array kaisa hona chahiye? | 19 | 19 | correct | Binary search ke liye array sorted hona chahiye. ([cs-notes.pdf, page 19]) |
| TCP aur UDP mein kya fark hai? | 15 | 15 | correct | Notes ke mutabiq, TCP (Transmission Control Protocol) connection-oriented aur reliable hai (yeh data ko order mein deliver karta hai, lost s |
| What is the capital of France? | - | - | correct refusal | Notes mein nahi mila |
| How do I train a neural network? | - | - | correct refusal | Notes mein nahi mila |
| Who won the 2011 Cricket World Cup? | - | - | correct refusal | Notes mein nahi mila |
| What is photosynthesis? | - | - | correct refusal | Notes mein nahi mila |
| Explain the React useEffect hook. | - | - | correct refusal | Notes mein nahi mila |
| What is the time complexity of decrease-key in a Fibonacci heap? | - | - | correct refusal | Notes mein nahi mila |
| What is a NoSQL database? | - | 1 | correct refusal | Notes mein nahi mila ([cs-notes.pdf, page 1]) |
| Kal ka weather kaisa rahega? | - | - | correct refusal | Notes mein nahi mila |

## Every answer: 800/150, top-3

The grader is an LLM, so check some of these verdicts by hand.

| Question | Expected page | Cited pages | Verdict | Answer |
|---|---|---|---|---|
| What is a partial dependency? | 3 | 3 | correct | A partial dependency is when a non-key column depends on only part of a composite primary key. (cs-notes.pdf, page 3) |
| What is the difference between DELETE and TRUNCATE? | 4 | 4 | correct | DELETE removes selected rows and can be rolled back. TRUNCATE removes all rows quickly and cannot use a WHERE clause. (cs-notes.pdf, page 4) |
| How is a weak entity drawn in an ER diagram? | 2 | 2 | correct | A weak entity is drawn as a double rectangle (cs-notes.pdf, page 2). |
| What are the three levels of the three-schema architecture? | 1 | 1 | correct | The three levels of the three-schema architecture are the internal level, the conceptual level, and the external level ([cs-notes.pdf, page  |
| What are the four necessary conditions for deadlock in an operating system? | 10 | 10 | correct | The four necessary conditions for deadlock in an operating system are: 1. Mutual exclusion 2. Hold and wait 3. No preemption 4. Circular wai |
| What is thrashing? | 11 | 11 | correct | Thrashing happens when a process spends more time swapping pages in and out than executing, because it does not have enough frames. (cs-note |
| What is a race condition? | 9 | 9 | correct | A race condition happens when two or more processes access shared data at the same time and the final result depends on the order in which t |
| What does the Process Control Block store? | 7 | 7 | correct | Based on the provided notes, the Process Control Block (PCB) stores everything the OS knows about a process: process ID, process state, prog |
| What is the three-way handshake in TCP? | 15 | 15 | correct | TCP sets up a connection with a three-way handshake: the client sends SYN, the server replies with SYN-ACK, and the client sends ACK. ([cs-n |
| What does ARP do? | 14 | 14 | correct | ARP (Address Resolution Protocol) finds the MAC address for a known IP address on the local network. (cs-notes.pdf, page 14) |
| What is the balance factor of an AVL tree? | 18 | 18 | correct | The balance factor of an AVL tree node is the height of its left subtree minus the height of its right subtree, and it must be -1, 0 or 1 fo |
| What is the load factor in hashing? | 20 | 20 | correct | The load factor is the number of stored keys divided by the table size. (cs-notes.pdf, page 20) |
| Who proposed the ER model? | 2 | 2 | correct | The ER model was proposed by Peter Chen in 1976. (cs-notes.pdf, page 2) |
| Which port does DNS use? | 16 | 16 | correct | DNS uses port 53. ([cs-notes.pdf, page 16]) |
| How many bits are in an IPv6 address? | 14 | 14 | correct | An IPv6 address is 128 bits long. ([cs-notes.pdf, page 14]) |
| What is the worst-case time complexity of quick sort? | 19 | 19 | correct | The worst-case time complexity of quick sort is $O(n^2)$. (cs-notes.pdf, page 19) |
| How many layers does the OSI model have? | 12 | 12 | correct | The OSI model has seven layers ([cs-notes.pdf, page 12]). |
| Which page replacement algorithm suffers from Belady's anomaly? | 11 | 11 | correct | FIFO suffers from Belady’s anomaly ([cs-notes.pdf, page 11]. |
| Which algorithm is used for deadlock avoidance? | 10 | 10 | correct | Deadlock avoidance uses the Banker’s algorithm ([cs-notes.pdf, page 10]). |
| How many usable hosts are in a /24 network? | 14 | 14 | correct | A /24 network has 254 addresses that can be given to hosts (usable hosts). (cs-notes.pdf, page 14) |
| How is deadlock detected in a database? | 5 | - | WRONG (false refusal) | Notes mein nahi mila |
| How is deadlock detected in an operating system? | 10 | 10 | correct | In an operating system, deadlock detection uses a resource allocation graph. With a single instance of each resource, a cycle in the graph m |
| Which data structure does BFS use? | 20 | 20 | correct | Based on the notes, Breadth First Search (BFS) uses a queue. (cs-notes.pdf, page 20) |
| Which routing protocol uses Dijkstra's algorithm? | 14 | 14 | correct | OSPF is a link state protocol, and link state routing uses Dijkstra’s algorithm ([cs-notes.pdf, page 14]). |
| What is the difference between flow control and congestion control? | 15 | 15 | correct | Based on the notes: - Flow control stops a fast sender from overflowing a slow receiver. - Congestion control stops senders from overloading |
| What is the difference between internal and external fragmentation? | 11 | 11 | correct | Internal fragmentation is wasted space inside an allocated block, for example in the last page of a process, whereas external fragmentation  |
| Why do we split a big table into smaller tables? | 3 | - | WRONG (false refusal) | Notes mein nahi mila |
| What happens when the CPU switches from one process to another? | 7 | 7 | correct | When the CPU moves from one process to another, a context switch happens. The OS saves the state of the current process in its PCB and loads |
| How does a computer get an IP address automatically when it joins a network? | 16 | 16 | correct | DHCP (Dynamic Host Configuration Protocol) gives a device an IP address automatically when it joins a network. (cs-notes.pdf, page 16) |
| Which sorting algorithm works best on an almost sorted list? | 19 | 19 | correct | Insertion sort works very well on a list that is already almost sorted (cs-notes.pdf, page 19). |
| Which traversal of a binary search tree gives the values in sorted order? | 18 | 18 | correct | Inorder traversal of a BST gives the values in sorted order. (cs-notes.pdf, page 18) |
| How can a low priority process be stopped from waiting forever? | 8 | 8 | correct | A low priority process can be prevented from waiting forever through a solution called aging, which slowly increases the priority of process |
| ACID mein D ka matlab kya hai? | 5 | 5 | correct | ACID mein D ka matlab Durability hai, jiska arth hai ki committed changes system crash ke baad bhi survive karte hain. (cs-notes.pdf, page 5 |
| Round Robin scheduling mein time quantum kya hota hai? | 8 | 8 | correct | Round Robin (RR) scheduling mein time quantum ek fixed time hota hai (jaise ki 4 ms) jo har process ko diya jata hai, aur uske baad process  |
| Stack aur queue mein kya fark hai? | 17 | 17 | correct | Stack aur queue mein main fark yeh hai ki stack sabse haal hi mein jode gaye (most recently added) element ko remove karta hai, jabki queue  |
| Binary search ke liye array kaisa hona chahiye? | 19 | 19 | correct | Binary search ke liye array sorted hona chahiye ([cs-notes.pdf, page 19]). |
| TCP aur UDP mein kya fark hai? | 15 | 15 | correct | TCP connection-oriented aur reliable hai: yeh data order mein deliver karta hai, khoye hue segments ko retransmit karta hai aur acknowledgem |
| What is the capital of France? | - | - | correct refusal | Notes mein nahi mila |
| How do I train a neural network? | - | - | correct refusal | Notes mein nahi mila |
| Who won the 2011 Cricket World Cup? | - | - | correct refusal | Notes mein nahi mila |
| What is photosynthesis? | - | - | correct refusal | Notes mein nahi mila |
| Explain the React useEffect hook. | - | - | correct refusal | Notes mein nahi mila |
| What is the time complexity of decrease-key in a Fibonacci heap? | - | - | correct refusal | Notes mein nahi mila |
| What is a NoSQL database? | - | - | correct refusal | Notes mein nahi mila |
| Kal ka weather kaisa rahega? | - | - | correct refusal | Notes mein nahi mila |
