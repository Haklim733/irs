import requests
from typing import List, Dict, Any
from pathlib import Path
import numpy as np
from langchain.docstore.document import Document
from langchain.vectorstores import Chroma
from langchain.text_splitter import CharacterTextSplitter
from langchain_community.document_loaders import DirectoryLoader

# Configuration
EMBEDDING_API_URL = "http://localhost:8000/embeddings"  # Update if your service runs on a different URL

def get_embeddings(texts: List[str]) -> List[List[float]]:
    """Get embeddings from the FastAPI service."""
    try:
        response = requests.post(
            EMBEDDING_API_URL,
            json={
                "texts": texts,
                "convert_to_numpy": True,
                "normalize_embeddings": True
            }
        )
        response.raise_for_status()
        return response.json()["embeddings"]
    except requests.exceptions.RequestException as e:
        print(f"Error getting embeddings: {e}")
        raise

class FastAPIEmbeddings:
    """Wrapper class to use with LangChain's ChromaDB integration."""
    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        return get_embeddings(texts)
    
    def embed_query(self, text: str) -> List[float]:
        return self.embed_documents([text])[0]

def load_documents(directory: Path):
    """Load documents from directory."""
    loader = DirectoryLoader(str(directory), glob="**/*.pdf")
    return loader.load()

def split_docs(docs, chunk_size=1000, chunk_overlap=200):
    """Split documents into chunks."""
    text_splitter = CharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap
    )
    return text_splitter.split_documents(docs)

def main():
    file_dir = Path(__file__).parents[3].resolve()
    print(f"📂 Loading documents from: {file_dir}/assets/")
    
    # Load and process documents
    docs = load_documents(file_dir / "assets")
    split_text = split_docs(docs)
    
    # Initialize ChromaDB with our FastAPI embeddings
    vector_store = Chroma(
        collection_name="irs_docs",
        embedding_function=FastAPIEmbeddings(),
        persist_directory=None  # In-memory mode
    )
    
    # Prepare documents for ChromaDB
    documents = [doc.page_content for doc in split_text]
    metadatas = [doc.metadata for doc in split_text]
    ids = [f"doc_{i}" for i in range(len(split_text))]
    
    # Add documents to the collection
    vector_store.add_texts(
        texts=documents,
        metadatas=metadatas,
        ids=ids
    )
    
    print(f"✅ Added {len(split_text)} document chunks to ChromaDB")
    
if __name__ == "__main__":
    main()