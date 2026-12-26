# Agent evaluation results

Date: 2026-12-26. LLM: `gemini-3.5-flash-lite` (also the grader). Questions: 45 (37 in notes, 8 outside). Web search: off (no TAVILY_API_KEY), so outside questions can only be refused.

| Metric | Agent |
|---|---|
| Answer correct (in notes) | 100% |
| Correct page cited (in notes) | 100% |
| Right tool on notes questions (searchNotes, no web) | 100% |
| Web used on notes questions (lower is better) | 0% |
| Outside questions: web answer or refusal, no notes page | 75% |
| Outside questions: tried webSearch | 75% |
| Tool calls per question | 1.2 |

Compare with the basic RAG baseline in tests/results.md.

## Every answer

The grader is an LLM, so check some of these verdicts by hand.

| Question | Expected page | Tools | Cited pages | Verdict | Answer |
|---|---|---|---|---|---|
| What is a partial dependency? | 3 | searchNotes | 3 | correct | A partial dependency is when a non-key column depends on only part of a composite primary key (cs-notes.pdf, page 3). |
| What is the difference between DELETE and TRUNCATE? | 4 | searchNotes | 4 | correct | According to the notes, **DELETE** is a DML (Data Manipulation Language) command that removes selected rows and can be rolled back. **TRUNCA |
| How is a weak entity drawn in an ER diagram? | 2 | searchNotes | 2 | correct | A weak entity is drawn as a **double rectangle** in an ER diagram (cs-notes.pdf, page 2). |
| What are the three levels of the three-schema architecture? | 1 | searchNotes | 1 | correct | The three-schema architecture has three levels: 1. **Internal level:** Describes how data is physically stored on disk. 2. **Conceptual leve |
| What are the four necessary conditions for deadlock in an operating system? | 10 | searchNotes | 10 | correct | The four necessary conditions for a deadlock (also known as the Coffman conditions) are: 1. **Mutual exclusion**: At least one resource must |
| What is thrashing? | 11 | searchNotes | 11 | correct | Thrashing happens when a process spends more time swapping pages in and out than executing, because it does not have enough frames (cs-notes |
| What is a race condition? | 9 | searchNotes | 9 | correct | A race condition happens when two or more processes access shared data at the same time and the final result depends on the order in which t |
| What does the Process Control Block store? | 7 | searchNotes | 7 | correct | The Process Control Block (PCB) stores everything the OS knows about a process, including: - Process ID - Process state - Program counter -  |
| What is the three-way handshake in TCP? | 15 | searchNotes | 15 | correct | TCP sets up a connection using a three-way handshake: the client sends a SYN message, the server replies with a SYN-ACK message, and the cli |
| What does ARP do? | 14 | searchNotes | 14 | correct | ARP (Address Resolution Protocol) finds the MAC address for a known IP address on the local network. (cs-notes.pdf, page 14) |
| What is the balance factor of an AVL tree? | 18 | searchNotes | 18 | correct | The balance factor of a node in an AVL tree is defined as the height of its left subtree minus the height of its right subtree. For every no |
| What is the load factor in hashing? | 20 | searchNotes | 20 | correct | The load factor is the number of stored keys divided by the table size. A high load factor causes more collisions, so the table is resized w |
| Who proposed the ER model? | 2 | searchNotes | 2 | correct | The ER model was proposed by Peter Chen in 1976 (cs-notes.pdf, page 2). |
| Which port does DNS use? | 16 | searchNotes | 16 | correct | DNS uses port 53, mostly over UDP (cs-notes.pdf, page 16). |
| How many bits are in an IPv6 address? | 14 | searchNotes | 14 | correct | An IPv6 address is 128 bits long (cs-notes.pdf, page 14). |
| What is the worst-case time complexity of quick sort? | 19 | searchNotes | 19 | correct | The worst-case time complexity of quick sort is $O(n^2)$, which happens when the pivot is always the smallest or largest element, for exampl |
| How many layers does the OSI model have? | 12 | searchNotes | 12 | correct | The OSI model has seven layers: Physical, Data Link, Network, Transport, Session, Presentation, and Application (cs-notes.pdf, page 12). |
| Which page replacement algorithm suffers from Belady's anomaly? | 11 | searchNotes | 11 | correct | FIFO (First-In, First-Out) page replacement algorithm suffers from Belady's anomaly, where adding more frames can sometimes cause an increas |
| Which algorithm is used for deadlock avoidance? | 10 | searchNotes | 10 | correct | Deadlock avoidance uses the Banker’s algorithm (cs-notes.pdf, page 10). |
| How many usable hosts are in a /24 network? | 14 | searchNotes | 14 | correct | A /24 network has 254 usable hosts (out of 256 total addresses, where the first is the network address and the last is the broadcast address |
| How is deadlock detected in a database? | 5 | searchNotes | 5 | correct | A deadlock in a database happens when two transactions each wait for a lock held by the other. It can be detected using a wait-for graph, wh |
| How is deadlock detected in an operating system? | 10 | searchNotes | 10 | correct | In an operating system, deadlock detection uses a **resource allocation graph**: * With a single instance of each resource, a cycle in the g |
| Which data structure does BFS use? | 20 | searchNotes | 20 | correct | Breadth First Search (BFS) uses a queue to visit the graph level by level (cs-notes.pdf, page 20). |
| Which routing protocol uses Dijkstra's algorithm? | 14 | searchNotes | 14 | correct | Link state routing protocols (such as OSPF) use Dijkstra's algorithm, where each router floods link information to all routers and runs Dijk |
| What is the difference between flow control and congestion control? | 15 | searchNotes | 15 | correct | Based on the notes, the differences are: * **Flow control** stops a fast sender from overflowing a slow receiver. It deals with the receiver |
| What is the difference between internal and external fragmentation? | 11 | searchNotes | 11, 11, 11, 11 | correct | Based on the notes, the differences between internal and external fragmentation are: * **Internal fragmentation** is the wasted space inside |
| Why do we split a big table into smaller tables? | 3 | searchNotes, searchNotes | 3 | correct | We split a big table into smaller tables (a process called normalization or decomposition) to reduce data redundancy and remove insertion, u |
| What happens when the CPU switches from one process to another? | 7 | searchNotes | 7 | correct | When the CPU switches from one process to another (known as a context switch), the operating system saves the state of the current process i |
| How does a computer get an IP address automatically when it joins a network? | 16 | searchNotes | 16 | correct | A computer gets an IP address automatically when it joins a network using DHCP (Dynamic Host Configuration Protocol). It works in four steps |
| Which sorting algorithm works best on an almost sorted list? | 19 | searchNotes | 19 | correct | Insertion sort works very well on a list that is already almost sorted because it has a best-case time complexity of $O(n)$ (compared to its |
| Which traversal of a binary search tree gives the values in sorted order? | 18 | searchNotes | 18 | correct | The inorder traversal of a binary search tree gives the values in sorted order (cs-notes.pdf, page 18). |
| How can a low priority process be stopped from waiting forever? | 8 | searchNotes | 8 | correct | A low-priority process can be stopped from waiting forever (starvation) by using a technique called **aging**, which slowly increases the pr |
| ACID mein D ka matlab kya hai? | 5 | searchNotes | 5 | correct | ACID mein **D** ka matlab **Durability** (स्थायित्व) hota hai. Iska arth hai ki ek baar transaction commit ho jaane ke baad, uske changes sy |
| Round Robin scheduling mein time quantum kya hota hai? | 8 | searchNotes | 8 | correct | Round Robin (RR) scheduling mein time quantum ek fixed time slice hota hai (jaise ki 4 ms), jo har process ko CPU par execute hone ke liye d |
| Stack aur queue mein kya fark hai? | 17 | searchNotes | 17 | correct | Stack aur Queue mein yeh mukhya farq hain: 1. **Working Principle:** - **Stack** ek **LIFO (Last In, First Out)** structure hai, yaani jo el |
| Binary search ke liye array kaisa hona chahiye? | 19 | searchNotes | 19 | correct | Binary search ke liye array **sorted** (kramanusar ya sorted order mein) hona chahiye (cs-notes.pdf, page 19). |
| TCP aur UDP mein kya fark hai? | 15 | searchNotes | 15, 15, 15, 15 | correct | TCP (Transmission Control Protocol) aur UDP (User Datagram Protocol) mein yeh mukhyantar hain: 1. **Connection Status & Reliability:** - **T |
| What is the capital of France? | - | - | - | WRONG (used notes) | The capital of France is Paris. |
| How do I train a neural network? | - | searchNotes, searchNotes, webSearch | - | correct refusal | Notes mein nahi mila |
| Who won the 2011 Cricket World Cup? | - | webSearch | - | correct refusal | Notes mein nahi mila |
| What is photosynthesis? | - | searchNotes, searchNotes, webSearch | - | correct refusal | Notes mein nahi mila |
| Explain the React useEffect hook. | - | searchNotes, searchNotes, webSearch | - | correct refusal | Notes mein nahi mila |
| What is the time complexity of decrease-key in a Fibonacci heap? | - | searchNotes, searchNotes, webSearch | - | correct refusal | Notes mein nahi mila |
| What is a NoSQL database? | - | searchNotes, searchNotes, webSearch | - | correct refusal | Notes mein nahi mila |
| Kal ka weather kaisa rahega? | - | - | - | WRONG (used notes) | Main aapke notes ya web search ke zariye weather forecasts ki jankari nahi de sakta, kyunki mera focus aapki padhai aur notes par hai! Agar  |
