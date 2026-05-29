# Qdrant
## Data Ingestion Pipelines

L'ingestion de données est une phase critique dans la construction de systèmes de recherche sémantique et de récupération d'informations basés sur des bases de données vectorielles. Elle implique la transformation de données brutes, souvent non structurées, en un format vectoriel qui peut être stocké, indexé et interrogé efficacement. Qdrant, en tant que base de données vectorielle performante, joue un rôle central dans ce processus en fournissant l'infrastructure nécessaire pour gérer des milliards de vecteurs et leurs métadonnées associées. Ce chapitre explore en profondeur les architectures, les concepts clés, les mécanismes d'indexation avancés et les meilleures pratiques pour la mise en œuvre de pipelines d'ingestion de données robustes et évolutifs avec Qdrant.

### Concepts Fondamentaux de l'Ingestion de Données

Au cœur de tout pipeline d'ingestion de données pour une base de données vectorielle se trouvent les **embeddings** et la gestion des **collections**.

#### Embeddings

Les embeddings sont des représentations numériques de données (texte, images, audio, etc.) sous forme de vecteurs dans un espace de haute dimension. Ces vecteurs sont conçus de manière à ce que les éléments sémantiquement similaires soient rapprochés dans cet espace. La qualité des embeddings est primordiale, car elle détermine directement la pertinence des résultats de recherche. [^1]

La génération d'embeddings implique l'utilisation de modèles d'apprentissage automatique spécialisés. Par exemple, pour le texte, des modèles comme `sentence-transformers/all-MiniLM-L6-v2` sont couramment utilisés, tandis que pour les images, des modèles comme `CLIP` (Contrastive Language-Image Pretraining) sont efficaces. [^1] Le processus de création d'embeddings transforme les données brutes en un format qui permet des comparaisons de similarité rapides et efficaces, agissant comme un pont pour stocker et récupérer des informations significatives dans Qdrant.

#### Collections Qdrant

Dans Qdrant, les données sont organisées en **collections**. Chaque collection représente un ensemble de points, où chaque point est constitué d'un ou plusieurs vecteurs (embeddings) et de leurs métadonnées associées, appelées **payloads**. [^1] La création d'une collection nécessite la spécification de la configuration des vecteurs, y compris leur dimension et la métrique de distance à utiliser pour la comparaison de similarité (par exemple, `Cosine`, `Dot`, `Euclid`).

```python
from qdrant_client import QdrantClient, models

def create_collection(collection_name):
    qdrant_client.create_collection(
        collection_name,
        vectors_config={
            "text_embedding": models.VectorParams(
                size=384,  # Dimension des embeddings de texte
                distance=models.Distance.COSINE,  # Similarité cosinus
            ),
            "image_embedding": models.VectorParams(
                size=512,  # Dimension des embeddings d'image
                distance=models.Distance.COSINE,  # Similarité cosinus
            ),
        },
    )

# Exemple de création de collection
# qdrant_client = QdrantClient(host="localhost", port=6333)
# create_collection("products-data")
```

Ce code illustre la création d'une collection capable de stocker des embeddings de texte (384 dimensions) et d'image (512 dimensions), en utilisant la similarité cosinus pour les deux types. Les payloads, qui sont des dictionnaires de métadonnées, sont essentiels pour le filtrage et le contexte lors des recherches.

### Architecture des Pipelines d'Ingestion de Données

Un pipeline d'ingestion de données typique pour Qdrant suit un flux général : acquisition des données, prétraitement, génération d'embeddings et chargement dans Qdrant. Des outils comme LangChain et LlamaIndex sont souvent utilisés pour orchestrer ces étapes. [^1], [^2]

#### Workflow Général

1.  **Source de Données :** Les données brutes peuvent provenir de diverses sources, telles que des buckets de stockage cloud (AWS S3), des bases de données (MongoDB), des documents PDF, des fichiers texte ou des images. [^1], [^2]
2.  **Prétraitement :** Cette étape implique l'extraction du contenu, le nettoyage, la normalisation et le découpage (chunking) des données en unités gérables. Pour les documents non structurés, des techniques comme l'OCR (Optical Character Recognition) ou des bibliothèques comme `unstructured` sont utilisées. [^1], [^2]
3.  **Génération d'Embeddings :** Les morceaux de données prétraités sont convertis en vecteurs numériques à l'aide de modèles d'embeddings appropriés.
4.  **Chargement dans Qdrant :** Les embeddings et leurs payloads sont insérés dans une collection Qdrant.

Le schéma suivant illustre une architecture d'ingestion de données courante :

| Composant | Rôle dans le Pipeline d'Ingestion |
| :-------- | :-------------------------------- |
| **S3 Bucket** | Stockage centralisé et évolutif pour divers types de fichiers (PDF, images, texte). [^1] |
| **LangChain** | Orchestrateur du pipeline, gère l'extraction, le prétraitement et le flux de données pour la génération d'embeddings. Simplifie le traitement des PDF. [^1] |
| **LlamaIndex** | Cadre pour la construction d'applications LLM, utilisé pour le découpage contextuel et l'enrichissement des métadonnées. [^2] |
| **Modèles d'Embeddings** | Transforment les données (texte, images) en représentations vectorielles numériques. [^1] |
| **Qdrant** | Base de données vectorielle qui stocke les embeddings et leurs payloads, permettant une recherche de similarité efficace. [^1] |

#### Exemple de Pipeline avec AWS S3 et LangChain

Un exemple concret de pipeline d'ingestion de données utilise AWS S3 comme source et LangChain pour l'orchestration. [^1]

1.  **Ingestion depuis S3 :** LangChain utilise `S3DirectoryLoader` pour charger des fichiers (PDF, images, texte) directement depuis un bucket S3. [^1]

    ```python
    from langchain_community.document_loaders import S3DirectoryLoader

    loader = S3DirectoryLoader(
        "product-dataset",  # Nom du bucket S3
        "p_1",  # Nom du dossier S3 contenant les données
        aws_access_key_id="YOUR_AWS_ACCESS_KEY_ID",
        aws_secret_access_key="YOUR_AWS_SECRET_ACCESS_KEY"
    )
    docs = loader.load()
    ```

2.  **Traitement des Documents et Génération d'Embeddings :** Des fonctions sont définies pour traiter différents types de fichiers (texte, image) et générer leurs embeddings respectifs. [^1]

    ```python
    from PIL import Image
    import io
    # Assurez-vous que 's3' est un client boto3 S3 initialisé

    def process_text(doc):
        source = doc.metadata['source']
        text = doc.page_content
        return source, text

    def parse_s3_url(s3_url):
        parts = s3_url.replace("s3://", "").split("/", 1)
        bucket_name = parts[0]
        object_key = parts[1]
        return bucket_name, object_key

    def process_image(doc):
        source = doc.metadata['source']
        bucket_name, object_key = parse_s3_url(source)
        # response = s3.get_object(Bucket=bucket_name, Key=object_key)
        # img_bytes = response['Body'].read()
        # img = Image.open(io.BytesIO(img_bytes))
        # return source, img
        return source, None # Placeholder for actual image processing
    ```

3.  **Chargement des Embeddings dans Qdrant :** Les embeddings générés sont ensuite insérés dans la collection Qdrant à l'aide de la méthode `upsert`. [^1]

    ```python
    from qdrant_client import models

    # qdrant_client doit être un client Qdrant initialisé

    def ingest_data(points):
        operation_info = qdrant_client.upsert(
            collection_name="products-data",
            points=points
        )
        return operation_info

    # Exemple de construction de PointStruct et d'ingestion
    # point = models.PointStruct(
    #     id=idx,
    #     vector={
    #         "text_embedding": models.Document(text=text_review, model="sentence-transformers/all-MiniLM-L6-v2"),
    #         "image_embedding": models.Image(image=product_image, model="Qdrant/clip-ViT-B-32-vision"),
    #     },
    #     payload={
    #         "review": text_review,
    #         "product_image": product_image_source
    #     },
    # )
    # points.append(point)
    # ingest_data(points)
    ```

### Prétraitement et Découpage (Chunking)

Le prétraitement des documents et le découpage en morceaux sont des étapes cruciales pour optimiser la pertinence de la récupération. Des outils comme LlamaIndex fournissent des fonctionnalités avancées pour ces tâches. [^2]

#### Extraction et Prétraitement de Documents

L'extraction du contenu des documents, y compris le texte, les tableaux et les images, est la première étape. Pour les PDF, des extracteurs comme `MarkdownPDFExtractor` peuvent convertir le contenu en un format Markdown structuré. Les images extraites peuvent être légendées à l'aide de modèles de vision par ordinateur. [^2]

#### Découpage Contextuel (Context Chunking)

Après l'extraction, le contenu est divisé en morceaux plus petits et gérables. La classe `SentenceSplitter` de LlamaIndex peut être utilisée pour diviser le texte en phrases ou paragraphes, en fonction de la taille de morceau et du chevauchement spécifiés. [^2]

```python
# Exemple de configuration de SentenceSplitter
# from llama_index.text_splitter import SentenceSplitter
# splitter = SentenceSplitter(
#     chunk_size=config["CHUNK_SIZE"],
#     chunk_overlap=config["CHUNK_OVERLAP"]
# )
```

Le découpage contextuel peut être amélioré par un algorithme de récupération contextuelle qui utilise un LLM (comme Llama-3.1 par Ollama) pour générer des extraits contextuels pour chaque morceau, fournissant des informations supplémentaires pour la compréhension du contenu. [^2]

#### Enrichissement des Métadonnées

L'ajout de métadonnées pertinentes à chaque morceau (nom de fichier, extension, catégorie, date de création, numéro de page, numéro de morceau) est essentiel pour filtrer les résultats et améliorer la capacité de recherche. [^2]

```python
# Exemple de métadonnées pour un morceau
# from llama_index.schema import Document
# metadata = {
#     "file_name": file_name,
#     "extension": file_extension,
#     "category": category,
#     "created_at": self.date,
#     "page_num": str(idx + 1),
#     "chunk_num": str(i + 1),
#     "highlighted_chunk": highlighted_chunk,
# }
# document = Document(
#     id_=f"{file_name}_{str(idx+1)}_{str(i+1)}",
#     text=chunk,
#     metadata=metadata,
#     # ... autres paramètres
# )
```

### Mécanismes d'Indexation et de Recherche

Qdrant utilise des mécanismes d'indexation sophistiqués pour garantir des recherches de similarité rapides et précises, même avec des milliards de vecteurs. Les principaux sont l'algorithme HNSW pour les vecteurs et les index de payload pour les métadonnées. [^3], [^4], [^5]

#### HNSW (Hierarchical Navigable Small Worlds)

L'algorithme HNSW est la pierre angulaire de la recherche de similarité à grande échelle dans Qdrant. Il s'agit d'une méthode d'**Approximate Nearest Neighbor (ANN)** qui offre un équilibre optimal entre vitesse et précision. [^3]

**Principe de Fonctionnement :** HNSW construit un graphe multicouche où chaque vecteur est un nœud. Les couches supérieures contiennent moins de nœuds avec des connexions larges, offrant une vue d'ensemble, tandis que les couches inférieures ont plus de nœuds avec des connexions plus spécifiques. [^4]

*   **Graphes Navigables Small-World (NSW) :** Chaque nœud (vecteur) est connecté à des voisins proches et à quelques voisins éloignés. La recherche commence à un nœud et se déplace de manière gloutonne vers les voisins les plus proches de la cible. [^3]
*   **Listes à Saut (Skip Lists) :** Similaires aux listes chaînées avec plusieurs couches, permettant des sauts rapides sur de nombreux éléments. [^3]
*   **Structure Hiérarchique :** HNSW combine ces idées en créant plusieurs couches, chacune étant son propre graphe small-world. L'insertion d'un nouveau vecteur l'assigne à des couches de manière probabiliste. [^3]

**Processus de Recherche :** La recherche commence à la couche supérieure du graphe, se déplaçant de manière gloutonne vers les voisins les plus proches. À chaque couche, l'algorithme explore les voisins du nœud actuel pour déterminer le meilleur chemin. Ce processus se poursuit vers les couches inférieures, affinant la recherche jusqu'à atteindre le niveau le plus bas et sélectionner les voisins les plus proches. [^4] Cela permet à HNSW de parcourir de grands espaces en temps logarithmique.

**Avantages de HNSW :**

*   **Vitesse et Précision :** HNSW est reconnu pour sa rapidité et sa précision, surpassant d'autres méthodes ANN. [^3]
*   **Efficacité :** Sa structure hiérarchique maintient les recherches rapides même avec des millions de vecteurs. [^3]
*   **Évolutivité :** Il gère efficacement les espaces de haute dimension, où les méthodes plus simples échouent en raison de la 
