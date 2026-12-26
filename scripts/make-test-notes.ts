// Writes data/cs-notes.pdf: 20 pages of test notes (DBMS, OS, networks, data structures)
// that tests/questions.csv is written against. data/ is not in git, so this recreates it.
// Run: npm run make-test-notes
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = "data/cs-notes.pdf";

// One entry per PDF page: [title, ...paragraphs]. ASCII only (the PDF uses a standard font).
const pages: string[][] = [
  ["Unit 1: Introduction to DBMS",
   "A Database Management System (DBMS) is software that stores, organizes and retrieves data. Examples are MySQL, PostgreSQL, Oracle and SQLite. Before DBMS, data was kept in flat files, which caused data redundancy, data inconsistency and difficulty in sharing data between programs.",
   "Advantages of DBMS: reduced redundancy, data consistency, data sharing, security through access control, backup and recovery, and support for concurrent users.",
   "The three-schema architecture has three levels. The internal level describes how data is physically stored on disk. The conceptual level describes what data is stored and the relationships between data. The external level describes the views that individual users see.",
   "Data independence means changing one level does not force changes in the level above. Physical data independence lets us change storage without changing the conceptual schema. Logical data independence lets us change the conceptual schema without changing external views. Logical data independence is harder to achieve.",
   "A DBA (Database Administrator) is responsible for schema definition, granting access, monitoring performance and taking backups."],
  ["Unit 2: Entity Relationship (ER) Model",
   "The ER model was proposed by Peter Chen in 1976. It describes data as entities, attributes and relationships, and is drawn as an ER diagram.",
   "An entity is a real-world object, such as a Student or a Course. An entity set is a collection of similar entities. In an ER diagram an entity is drawn as a rectangle, an attribute as an ellipse and a relationship as a diamond.",
   "Types of attributes: a simple attribute cannot be divided (Roll No). A composite attribute can be divided (Name into First and Last). A multivalued attribute can have many values (Phone Numbers) and is drawn as a double ellipse. A derived attribute is calculated from another attribute (Age from Date of Birth) and is drawn as a dashed ellipse.",
   "A weak entity has no primary key of its own and depends on a strong entity. It is drawn as a double rectangle, and its identifying relationship is drawn as a double diamond.",
   "Cardinality ratios are one-to-one, one-to-many, many-to-one and many-to-many. Participation can be total (every entity takes part, drawn with a double line) or partial (single line)."],
  ["Unit 3: Normalization",
   "Normalization is the process of organizing tables to reduce redundancy and remove insertion, update and deletion anomalies. It is based on functional dependencies. A functional dependency X -> Y means the value of X decides the value of Y.",
   "First Normal Form (1NF): every column holds atomic values, with no repeating groups or multivalued cells.",
   "Second Normal Form (2NF): the table is in 1NF and has no partial dependency. A partial dependency is when a non-key column depends on only part of a composite primary key.",
   "Third Normal Form (3NF): the table is in 2NF and has no transitive dependency. A transitive dependency is when a non-key column depends on another non-key column.",
   "Boyce-Codd Normal Form (BCNF): for every functional dependency X -> Y, X must be a super key. BCNF is stricter than 3NF. Every BCNF table is in 3NF, but not every 3NF table is in BCNF.",
   "Decomposition should be lossless join, so the original table can be rebuilt by joining the parts, and should preserve dependencies where possible."],
  ["Unit 4: SQL Basics and Joins",
   "SQL commands are grouped into categories. DDL (Data Definition Language): CREATE, ALTER, DROP, TRUNCATE. DML (Data Manipulation Language): INSERT, UPDATE, DELETE. DQL (Data Query Language): SELECT. DCL (Data Control Language): GRANT, REVOKE. TCL (Transaction Control Language): COMMIT, ROLLBACK, SAVEPOINT.",
   "DELETE removes selected rows and can be rolled back. TRUNCATE removes all rows quickly and cannot use a WHERE clause. DROP removes the whole table including its structure.",
   "WHERE filters rows before grouping. HAVING filters groups after GROUP BY. Aggregate functions are COUNT, SUM, AVG, MIN and MAX.",
   "An INNER JOIN returns only rows that match in both tables. A LEFT JOIN returns all rows from the left table and matching rows from the right, with NULL where there is no match. A RIGHT JOIN does the same for the right table. A FULL OUTER JOIN returns all rows from both tables. A CROSS JOIN returns the Cartesian product. A SELF JOIN joins a table with itself."],
  ["Unit 5: Transactions and Concurrency Control",
   "A transaction is a group of operations that runs as one unit of work, for example transferring money from account A to account B.",
   "ACID properties: Atomicity means all operations happen or none happen. Consistency means the database moves from one valid state to another. Isolation means concurrent transactions do not affect each other. Durability means committed changes survive a system crash.",
   "Transaction states are Active, Partially Committed, Committed, Failed and Aborted.",
   "Problems in concurrent execution: dirty read (reading uncommitted data), lost update (one write overwrites another), and unrepeatable read (the same read gives different values).",
   "Two-Phase Locking (2PL) guarantees conflict serializability. In the growing phase a transaction only acquires locks. In the shrinking phase it only releases locks. A shared lock (S) allows reading, and an exclusive lock (X) allows reading and writing.",
   "A deadlock happens when two transactions each wait for a lock held by the other. It can be detected with a wait-for graph: a cycle in the graph means a deadlock."],
  ["Unit 6: Introduction to Operating Systems",
   "An operating system (OS) is system software that manages hardware and provides services to programs. Examples are Windows, Linux, macOS and Android.",
   "Main functions of an OS: process management, memory management, file management, device management, security and providing a user interface.",
   "The kernel is the core of the OS. A monolithic kernel runs all OS services in kernel space, which is fast, but a bug can crash the whole system. Linux uses a monolithic kernel. A microkernel keeps only basic services such as scheduling and inter-process communication in the kernel and runs the rest in user space, which is safer but slower.",
   "The CPU runs in two modes. In user mode a program cannot access hardware directly. In kernel mode the OS has full access. A mode bit tells which mode is active.",
   "A system call is how a program asks the OS for a service, such as read(), write(), open() or fork(). A system call switches the CPU from user mode to kernel mode.",
   "Types of OS: batch, time-sharing, real-time, distributed and embedded. A real-time OS must respond within a fixed deadline, for example in airbag controllers."],
  ["Unit 7: Processes and Threads",
   "A process is a program in execution. A program is passive (a file on disk), while a process is active and has its own memory: code, data, heap and stack sections.",
   "Process states: New, Ready, Running, Waiting (Blocked) and Terminated. A process moves from Running to Waiting when it needs I/O, and from Waiting to Ready when the I/O finishes.",
   "The Process Control Block (PCB) stores everything the OS knows about a process: process ID, process state, program counter, CPU registers, scheduling information, memory information and the list of open files.",
   "A context switch happens when the CPU moves from one process to another. The OS saves the state of the current process in its PCB and loads the saved state of the next process. Context switching is pure overhead, because no useful work is done during it.",
   "A thread is the smallest unit of CPU execution inside a process. Threads of the same process share code, data and open files, but each thread has its own stack, registers and program counter. Creating a thread is cheaper than creating a process.",
   "In Unix, fork() creates a new child process that is a copy of the parent. fork() returns 0 in the child and the child's process ID in the parent."],
  ["Unit 8: CPU Scheduling",
   "CPU scheduling decides which process in the ready queue gets the CPU next. Scheduling can be preemptive (the OS can take the CPU away) or non-preemptive (the process keeps the CPU until it finishes or waits).",
   "Formulas: Turnaround time = Completion time - Arrival time. Waiting time = Turnaround time - Burst time. Response time = First run time - Arrival time.",
   "First Come First Serve (FCFS) runs processes in arrival order. It is simple but suffers from the convoy effect, where short processes wait behind one long process.",
   "Shortest Job First (SJF) picks the process with the smallest burst time and gives the minimum average waiting time. Its preemptive version is Shortest Remaining Time First (SRTF). The problem is that burst time is not known in advance.",
   "Round Robin (RR) gives each process a fixed time quantum, for example 4 ms, and then moves it to the back of the ready queue. A very large quantum makes RR behave like FCFS, and a very small quantum causes too many context switches. RR is used in time-sharing systems.",
   "Priority scheduling runs the highest priority process first. It can cause starvation, where a low priority process never runs. The solution is aging: slowly increasing the priority of processes that have waited a long time."],
  ["Unit 9: Process Synchronization",
   "A race condition happens when two or more processes access shared data at the same time and the final result depends on the order in which they run.",
   "The critical section is the part of code that accesses shared data. A solution to the critical section problem must satisfy three requirements: mutual exclusion (only one process in the critical section at a time), progress (a process outside cannot block others from entering), and bounded waiting (a process will enter after a limited number of turns).",
   "Peterson's solution solves the critical section problem for two processes using two variables: a flag array and a turn variable.",
   "A semaphore is an integer variable used for synchronization with two atomic operations: wait() (also called P), which decrements the value and blocks if it becomes negative, and signal() (also called V), which increments it. A binary semaphore takes only the values 0 and 1. A counting semaphore can take any value and controls access to a pool of resources.",
   "A mutex is a lock that only the thread that locked it can unlock.",
   "Classic synchronization problems are the producer-consumer (bounded buffer) problem, the readers-writers problem and the dining philosophers problem."],
  ["Unit 10: Deadlocks in Operating Systems",
   "In an operating system, a deadlock is a situation where a set of processes are blocked because each process holds a resource and waits for a resource held by another process.",
   "Four necessary conditions (Coffman conditions) must all hold for a deadlock: mutual exclusion, hold and wait, no preemption, and circular wait.",
   "Deadlock prevention breaks at least one of the four conditions, for example by making a process request all its resources at once (removes hold and wait) or by numbering resources and requesting them in order (removes circular wait).",
   "Deadlock avoidance uses the Banker's algorithm. Before giving a resource, the OS checks whether the system stays in a safe state. A safe state means there is at least one order (a safe sequence) in which all processes can finish.",
   "Deadlock detection uses a resource allocation graph. With a single instance of each resource, a cycle in the graph means a deadlock. With multiple instances, a cycle means a deadlock is possible but not certain.",
   "Recovery from deadlock: kill one or more processes, or preempt resources from them. Many systems such as Windows and Linux simply ignore deadlocks, which is called the ostrich algorithm."],
  ["Unit 11: Memory Management",
   "Paging divides physical memory into fixed-size blocks called frames and logical memory into blocks of the same size called pages. The page table maps each page to a frame. A TLB (Translation Lookaside Buffer) is a small fast cache of recent page table entries.",
   "Internal fragmentation is wasted space inside an allocated block, for example in the last page of a process. External fragmentation is free memory split into small pieces that are not next to each other. Paging removes external fragmentation but can cause internal fragmentation.",
   "Segmentation divides a program into variable-size logical parts such as code, stack and data. It can cause external fragmentation.",
   "Virtual memory lets a process run even if only part of it is in RAM. A page fault happens when the needed page is not in memory and must be loaded from disk.",
   "Page replacement algorithms: FIFO replaces the oldest page, LRU replaces the least recently used page, and Optimal replaces the page that will not be used for the longest time. Optimal gives the fewest page faults but cannot be implemented in practice. FIFO suffers from Belady's anomaly, where adding more frames increases page faults.",
   "Thrashing happens when a process spends more time swapping pages in and out than executing, because it does not have enough frames."],
  ["Unit 12: Network Models",
   "The OSI model has seven layers. From bottom to top they are Physical, Data Link, Network, Transport, Session, Presentation and Application. A trick to remember them is: Please Do Not Throw Sausage Pizza Away.",
   "Physical layer: sends raw bits over cables or radio. Data Link layer: sends frames between devices on the same network using MAC addresses. Network layer: moves packets between networks using IP addresses and routing. Transport layer: gives end-to-end delivery using segments and port numbers. Session layer: opens and closes sessions. Presentation layer: handles encryption, compression and data format. Application layer: services used by programs, such as HTTP and DNS.",
   "The TCP/IP model has four layers: Network Access (Link), Internet, Transport and Application. It is the model used by the real internet.",
   "Data units by layer: bits (Physical), frames (Data Link), packets (Network), segments (Transport) and data or messages (Application).",
   "Devices by layer: a hub works at the Physical layer, a switch at the Data Link layer and a router at the Network layer."],
  ["Unit 13: Data Link Layer",
   "The data link layer does framing, physical addressing, error control, flow control on a single link and access control to the shared medium.",
   "A MAC address is a 48-bit hardware address burned into the network card, usually written in hexadecimal like 00:1A:2B:3C:4D:5E.",
   "Error detection: a parity bit detects single-bit errors. CRC (Cyclic Redundancy Check) uses polynomial division and detects burst errors, and it is used in Ethernet. A checksum adds up the data words. Hamming code can detect and correct single-bit errors.",
   "Access control: in CSMA/CD (Carrier Sense Multiple Access with Collision Detection), used in classic wired Ethernet, a device listens before sending and stops and retries if a collision is detected. In CSMA/CA (Collision Avoidance), used in Wi-Fi, a device tries to avoid collisions before they happen, because wireless devices cannot detect collisions reliably.",
   "A hub sends every frame to all ports. A switch learns MAC addresses and sends a frame only to the port of the destination, which reduces collisions.",
   "Stop-and-wait ARQ sends one frame and waits for an acknowledgement. Go-Back-N and Selective Repeat send many frames before waiting."],
  ["Unit 14: Network Layer and IP Addressing",
   "An IPv4 address is 32 bits long, written as four decimal numbers like 192.168.1.10. An IPv6 address is 128 bits long and written in hexadecimal. IPv6 was created because IPv4 addresses ran out.",
   "Old IPv4 classes: Class A (first octet 1 to 126), Class B (128 to 191) and Class C (192 to 223). Today CIDR notation is used instead, such as 192.168.1.0/24, where /24 means the first 24 bits are the network part.",
   "A /24 network has 256 addresses, of which 254 can be given to hosts, because the first is the network address and the last is the broadcast address. The subnet mask of a /24 network is 255.255.255.0.",
   "Private address ranges are 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16. NAT (Network Address Translation) lets many devices with private addresses share one public address.",
   "Routing algorithms: distance vector routing shares the routing table with neighbours and uses the Bellman-Ford algorithm. RIP is a distance vector protocol and uses hop count. Link state routing floods link information to all routers, and each router runs Dijkstra's algorithm. OSPF is a link state protocol.",
   "ARP (Address Resolution Protocol) finds the MAC address for a known IP address on the local network. ICMP carries error messages and is used by ping."],
  ["Unit 15: Transport Layer",
   "TCP (Transmission Control Protocol) is connection-oriented and reliable: it delivers data in order, retransmits lost segments and uses acknowledgements. UDP (User Datagram Protocol) is connectionless and unreliable, but faster with less overhead. UDP is used for DNS queries, video streaming, online games and voice calls.",
   "TCP sets up a connection with a three-way handshake: the client sends SYN, the server replies with SYN-ACK, and the client sends ACK. A connection is closed with FIN messages.",
   "Port numbers are 16 bits, from 0 to 65535. Ports 0 to 1023 are well-known ports.",
   "Flow control stops a fast sender from overflowing a slow receiver. TCP uses a sliding window, where the receiver advertises how much data it can accept. Congestion control stops senders from overloading the network itself.",
   "TCP congestion control: in slow start the congestion window starts small and doubles every round trip until it reaches a threshold. After that, congestion avoidance increases the window by one segment per round trip. On packet loss the window is reduced. This pattern is called AIMD (Additive Increase, Multiplicative Decrease)."],
  ["Unit 16: Application Layer",
   "HTTP (HyperText Transfer Protocol) transfers web pages and uses port 80. HTTPS is HTTP over TLS encryption and uses port 443. HTTP is stateless, so websites use cookies to remember users.",
   "Common HTTP methods are GET (read data), POST (send data), PUT (update) and DELETE (remove). Status code 200 means OK, 404 means Not Found and 500 means Internal Server Error.",
   "DNS (Domain Name System) turns domain names such as example.com into IP addresses. DNS uses port 53, mostly over UDP.",
   "Email protocols: SMTP sends email and uses port 25. POP3 (port 110) downloads email to one device. IMAP (port 143) keeps email on the server and syncs it across devices.",
   "FTP transfers files and uses port 21 for control and port 20 for data. SSH gives a secure remote login on port 22.",
   "DHCP (Dynamic Host Configuration Protocol) gives a device an IP address automatically when it joins a network. It works in four steps called DORA: Discover, Offer, Request and Acknowledge."],
  ["Unit 17: Arrays, Linked Lists, Stacks and Queues",
   "An array stores elements in continuous memory, so any element can be accessed in O(1) time by index. Inserting or deleting in the middle takes O(n), because elements must be shifted.",
   "A linked list stores elements in nodes, where each node points to the next. Insertion at the head takes O(1), but accessing the k-th element takes O(n). A doubly linked list has pointers to both the next and previous node.",
   "A stack is a LIFO (Last In, First Out) structure. push adds an element on top and pop removes the top element. Stacks are used for function calls, undo operations, checking balanced brackets and evaluating postfix expressions. Stack overflow happens when pushing onto a full stack.",
   "A queue is a FIFO (First In, First Out) structure. enqueue adds at the rear and dequeue removes from the front. Queues are used in printer spooling and CPU scheduling.",
   "The main difference: a stack removes the most recently added element, while a queue removes the oldest element.",
   "A circular queue reuses empty space at the front by wrapping around. A deque allows insertion and deletion at both ends. A priority queue removes the element with the highest priority first and is usually built with a heap."],
  ["Unit 18: Trees",
   "A tree is a hierarchical structure of nodes. The top node is the root, and nodes with no children are leaves. In a binary tree every node has at most two children.",
   "In a binary search tree (BST), every value in the left subtree is smaller than the node and every value in the right subtree is larger. Search, insert and delete take O(log n) on average, but O(n) in the worst case, when the tree becomes a straight line.",
   "Tree traversals: inorder (left, root, right), preorder (root, left, right), postorder (left, right, root) and level order (level by level). Inorder traversal of a BST gives the values in sorted order.",
   "An AVL tree is a self-balancing BST. The balance factor of a node is the height of its left subtree minus the height of its right subtree, and it must be -1, 0 or 1 for every node. When it goes outside this range, the tree is fixed with rotations: LL, RR, LR and RL.",
   "A heap is a complete binary tree. In a max-heap every parent is greater than or equal to its children, so the largest element is at the root. In a min-heap the smallest element is at the root.",
   "A B-tree is a balanced tree where each node can have many keys and children. B-trees and B+ trees are used for indexes in databases and file systems, because they reduce disk reads."],
  ["Unit 19: Sorting and Searching",
   "Bubble sort repeatedly swaps neighbouring elements that are in the wrong order. Its time complexity is O(n^2).",
   "Insertion sort builds the sorted list one element at a time. It is O(n^2) in the worst case but O(n) in the best case, so it works very well on a list that is already almost sorted.",
   "Selection sort repeatedly picks the smallest remaining element. It is always O(n^2) but makes very few swaps.",
   "Merge sort divides the list into halves, sorts each half and merges them. It is always O(n log n), it is stable, and it needs O(n) extra space.",
   "Quick sort picks a pivot and partitions the list around it. Its average time is O(n log n), but its worst case is O(n^2), which happens when the pivot is always the smallest or largest element, for example on an already sorted list with the first element as pivot. It sorts in place.",
   "Heap sort uses a max-heap and is O(n log n), but it is not stable. A stable sort keeps equal elements in their original order.",
   "Linear search checks every element and takes O(n). Binary search repeatedly halves the search range and takes O(log n), but it only works on a sorted array."],
  ["Unit 20: Hashing and Graphs",
   "Hashing stores keys in a table using a hash function that turns a key into an index. Search, insert and delete take O(1) on average.",
   "A collision happens when two keys get the same index. In chaining, each slot holds a linked list of keys. In open addressing, the key is placed in another free slot using linear probing, quadratic probing or double hashing.",
   "The load factor is the number of stored keys divided by the table size. A high load factor causes more collisions, so the table is resized when the load factor gets too high.",
   "A graph is a set of vertices connected by edges. An adjacency matrix uses O(V^2) space and is good for dense graphs. An adjacency list uses O(V + E) space and is good for sparse graphs.",
   "Breadth First Search (BFS) visits the graph level by level using a queue, and finds the shortest path in an unweighted graph. Depth First Search (DFS) goes as deep as possible first, using a stack or recursion.",
   "Dijkstra's algorithm finds the shortest path from one source when all edge weights are non-negative. Topological sort orders the vertices of a directed acyclic graph (DAG) so every edge goes from earlier to later.",
   "A minimum spanning tree (MST) connects all vertices with the least total edge weight. Prim's algorithm grows the tree from one vertex, and Kruskal's algorithm adds edges in order of weight while avoiding cycles."],
];

const wrap = (s: string, width = 88) => {
  const lines: string[] = [];
  let line = "";
  for (const word of s.split(" ")) {
    if ((line + " " + word).trim().length > width) { lines.push(line); line = word; }
    else line = (line + " " + word).trim();
  }
  if (line) lines.push(line);
  return lines;
};
const esc = (s: string) => s.replace(/[\\()]/g, (c) => "\\" + c);

// Minimal PDF writer: one Helvetica font, one text stream per page.
const objs: string[] = []; // object n is objs[n - 1]
const add = (body: string) => objs.push(body);
const catalog = add(""), pagesObj = add(""), font = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
const kids: number[] = [];
for (const [title, ...paras] of pages) {
  let ops = `BT /F1 16 Tf 50 790 Td (${esc(title)}) Tj ET\nBT /F1 11 Tf 14 TL 50 760 Td\n`;
  for (const p of paras) { for (const l of wrap(p)) ops += `(${esc(l)}) Tj T*\n`; ops += "T*\n"; }
  ops += "ET";
  const content = add(`<< /Length ${Buffer.byteLength(ops)} >>\nstream\n${ops}\nendstream`);
  kids.push(add(`<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`));
}
objs[catalog - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
objs[pagesObj - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;

let pdf = "%PDF-1.4\n";
const offsets: number[] = [];
objs.forEach((o, i) => { offsets.push(Buffer.byteLength(pdf)); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
const xref = Buffer.byteLength(pdf);
pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
pdf += `trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

mkdirSync("data", { recursive: true });
writeFileSync(OUT, pdf, "latin1");
console.log(`${OUT}: ${kids.length} pages`);
