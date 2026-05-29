# Shell
## Cloud and Remote Infrastructure Workflows

L'avènement du Cloud Computing n'a pas diminué l'importance de la ligne de commande. Au contraire, les principaux fournisseurs de cloud (AWS, Google Cloud, Microsoft Azure) fournissent des interfaces de ligne de commande (**CLI**) extrêmement puissantes qui permettent aux ingénieurs d'administrer, de configurer et de provisionner des ressources d'infrastructure complexes directement depuis leur Shell local ou des terminaux cloud intégrés [1].

### Les Interfaces de Ligne de Commande Cloud (CLI)

Les outils de CLI Cloud traduisent les commandes textuelles saisies par l'utilisateur en requêtes d'API REST structurées envoyées aux serveurs du fournisseur cloud [1]. Cela permet d'automatiser entièrement la gestion de l'infrastructure via des scripts Shell, une approche connue sous le nom d'**Infrastructure as Code (IaC)** légère.

```
+-------------+          Commande CLI          +-------------------+
|  Terminal   | -----------------------------> |   AWS / GCP /     |
| Utilisateur |     [Requête API HTTPS]        |  Azure Cloud API  |
+-------------+                                +-------------------+
```

### Exemples d'Automatisation Multi-Cloud

Le tableau suivant présente les commandes équivalentes pour effectuer des tâches d'infrastructure courantes chez les trois principaux fournisseurs de cloud [1] [2] :

| Opération Cloud | AWS CLI (`aws`) | Google Cloud SDK (`gcloud`) | Azure CLI (`az`) |
| :--- | :--- | :--- | :--- |
| **Lister les instances VM** | `aws ec2 describe-instances` | `gcloud compute instances list` | `az vm list` [2] |
| **Démarrer une instance VM** | `aws ec2 start-instances` | `gcloud compute instances start` | `az vm start` |
| **Uploader un fichier** | `aws s3 cp file.txt s3://bucket` | `gcloud storage cp file.txt gs://bucket` | `az storage blob upload` |

### Les Environnements Cloud Shell intégrés

Pour faciliter l'accès à leurs outils d'administration sans nécessiter d'installation locale, les fournisseurs proposent des terminaux intégrés directement dans l'interface web de leur console d'administration, appelés **Cloud Shell** [2] [3].

Ces environnements fournissent une machine virtuelle Linux temporaire et gratuite, préconfigurée avec tous les SDK nécessaires, les outils d'orchestration (comme Terraform et Ansible), et un Shell interactif standard (généralement Bash) [2] [3].

```bash
# Exemple d'automatisation cloud dans AWS Cloud Shell :
# Récupérer l'ID de l'instance ayant le tag "Production" et la redémarrer
INSTANCE_ID=$(aws ec2 describe-instances --filters "Name=tag:Env,Values=Production" --query "Reservations[*].Instances[*].InstanceId" --output text)
aws ec2 reboot-instances --instance-ids "$INSTANCE_ID"
```

### Références
* [1] [Compare AWS, Azure and GCP CLI services - Google Cloud](https://docs.cloud.google.com/docs/get-started/aws-azure-gcp-service-comparison)
* [2] [Using azure-cli with Azure Cloud Shell - Medium](https://ravishtiwari.medium.com/using-azure-cli-with-azure-cloud-shell-330c71dbe751)
* [3] [Let's compare cloud shells - Seroter Blog](https://seroter.com/2021/02/03/lets-compare-the-cloud-shells-offered-by-aws-microsoft-azure-and-google-cloud-platform/)
