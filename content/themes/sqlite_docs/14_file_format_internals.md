# SQLite
## File Format Internals

### Overview
Le format de fichier de SQLite est l'un de ses composants les plus précieux. Défini de manière rigoureuse, stable et rétrocompatible depuis la version 3.0.0 (parue en 2004), ce format binaire est certifié par la Bibliothèque du Congrès américain comme un format de préservation à long terme pour les données numériques [1] [2]. Comprendre la structure interne du fichier SQLite permet de comprendre comment les données sont physiquement organisées et accédées au niveau du bit.

### Core Concepts and Terminology
* **B-Tree Cell (Cellule B-Tree)** : La structure de données élémentaire stockée dans une page B-Tree. Une cellule contient une clé (par exemple, le `rowid`) et une charge utile (payload) contenant les données de la ligne [1] [3].
* **Cell Payload Overflow (Débordement de charge utile)** : Le mécanisme par lequel SQLite déporte les données d'une ligne trop grande vers des pages secondaires de débordement [1].
* **Pointer Map (Ptrmap)** : Une page spéciale contenant des pointeurs arrière qui associent chaque page à son parent, facilitant la relocalisation des pages lors de l'auto-vacuum [1].
* **Varint (Variable-length Integer)** : Un entier codé sur un nombre variable d'octets (de 1 à 9 octets) pour économiser l'espace disque en fonction de la valeur numérique stockée [1].

### Physical File Layout and B-Tree Page Structure
Un fichier de base de données SQLite est une séquence de pages physiques numérotées à partir de 1 [1]. Chaque page B-Tree possède une structure interne rigoureuse composée de quatre sections distinctes [1] :

```
+--------------------------------------------------+
| En-tête de page B-Tree (8 ou 12 octets)          |
+--------------------------------------------------+
| Tableau de pointeurs de cellules (Cell Pointers) |
| [ ptr0, ptr1, ptr2, ... ]                        |
+--------------------------------------------------+
| Zone d'espace libre (Unallocated Space)          |
| (Grandit vers le bas)                            |
|                                                  |
|                                                  |
| (Grandit vers le haut)                           |
+--------------------------------------------------+
| Zone des cellules (Cells)                        |
| [ Cellule N, Cellule N-1, ... ]                  |
+--------------------------------------------------+
```

#### 1. L'En-tête de page B-Tree (8 ou 12 octets)
L'en-tête de page commence au tout début de la page (sauf pour la page 1, où il commence à l'offset 100 en raison de l'en-tête de fichier) [1]. Il contient les champs suivants [1] :
* **Type de page (1 octet)** : Indique la nature de la page :
  * `0x02` : Page intérieure d'index B-Tree.
  * `0x05` : Page intérieure de table B-Tree.
  * `0x0a` : Page feuille d'index B-Tree.
  * `0x0d` : Page feuille de table B-Tree.
* **Début du premier bloc libre (2 octets)** : Offset vers le premier bloc de mémoire libre dans la page.
* **Nombre de cellules (2 octets)** : Le nombre de cellules stockées dans cette page.
* **Début de la zone des cellules (2 octets)** : Offset indiquant le début physique de la zone contenant les données des cellules.
* **Nombre d'octets fragmentés libres (1 octet)** : Nombre d'octets perdus sous forme de fragments inutilisables dans la page.
* **Pointeur de page droite (4 octets)** : Présent uniquement dans les pages intérieures (`0x02` et `0x05`), il pointe vers la page fille la plus à droite.

#### 2. Le Tableau de pointeurs de cellules (Cell Pointer Array)
Situé immédiatement après l'en-tête, ce tableau contient des entiers de 2 octets représentant des offsets pointant vers le début de chaque cellule dans la page [1]. Les pointeurs sont triés selon l'ordre logique des clés, bien que les cellules physiques correspondantes puissent être stockées dans n'importe quel ordre dans la zone des cellules [1].

#### 3. La Zone des Cellules (Cells)
Les cellules sont insérées à partir de la fin de la page et progressent vers le haut (vers le tableau de pointeurs) [1]. Chaque cellule d'une page feuille de table B-Tree (`0x0d`) contient [1] :
* **Taille de la charge utile (Payload Size)** : Codée sous forme de varint [1].
* **Clé de ligne (rowid)** : Codée sous forme de varint [1].
* **Données de la charge utile (Payload)** : Contient l'en-tête d'enregistrement et les valeurs des colonnes [1].
* **Pointeur de page de débordement (4 octets)** : Présent uniquement si la taille de la charge utile dépasse le seuil maximal autorisé pour la page, il contient le numéro de la première page de débordement [1].

### Cell Payload Overflow (Débordement)
Pour éviter qu'une seule très grande ligne (contenant par exemple un grand BLOB ou un long texte) ne monopolise une page B-Tree complète (ce qui briserait l'efficacité de l'arborescence), SQLite impose une limite stricte [1].
* Si la taille de la charge utile dépasse une fraction maximale définie (généralement environ 25 % de la taille de la page), SQLite stocke uniquement la portion initiale des données dans la cellule B-Tree [1].
* Le reste des données est écrit dans une chaîne de **Pages de débordement (Overflow Pages)** liées les unes aux autres par des pointeurs de 4 octets situés à la fin de chaque page [1].

### Best Practices and Production Recommendations
* **Concevoir des lignes compactes** : Pour maximiser les performances de recherche, concevez votre schéma de manière à ce que la majorité des lignes tiennent entièrement dans les pages B-Tree sans déclencher de débordement. Si vous devez stocker de grands fichiers binaires (images, documents), lisez la documentation officielle sur le stockage interne vs externe des BLOBs [4]. Il est souvent préférable de stocker les grands BLOBs dans des fichiers individuels sur le système de fichiers et de n'enregistrer que leur chemin dans SQLite [4].
* **Utiliser l'utilitaire `sqlite3_analyzer`** : Cet outil officiel lit le fichier de base de données physique et génère un rapport extrêmement détaillé montrant l'espace disque exact consommé par chaque table et index, le taux de remplissage des pages, le nombre de pages de débordement créées et le niveau de fragmentation. Utilisez ce rapport pour valider vos choix de conception de schéma.

### Common Mistakes
* **Modifier le fichier physique avec un éditeur hexadécimal** : Tenter de réparer une base de données corrompue en modifiant manuellement les bits du fichier principal sans maîtriser parfaitement la spécification binaire. Cela détruit généralement définitivement le fichier. Utilisez plutôt la commande de récupération `.recover` du CLI de SQLite.

### References
[1] Database File Format. https://sqlite.org/fileformat.html  
[2] SQLite, Version 3 (Library of Congress). https://www.loc.gov/preservation/digital/formats/fdd/fdd000461.shtml  
[3] Exploring SQLite's Internals. https://www.bswanson.dev/blog/exploring-sqlite-internals/  
[4] Internal versus External Blob Storage. https://sqlite.org/intern_vs_extern_blobs.html
