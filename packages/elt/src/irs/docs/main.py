import os
import sys
from pathlib import Path
from typing import List, Dict, Any

from langchain.vectorstores import Chroma
from langchain.docstore.document import Document

from .load import FastAPIEmbeddings

def load_vector_store() -> Chroma:
    """
    Load the Chroma vector store with the same configuration as in load.py
    """
    # Initialize ChromaDB with the same configuration
    vector_store = Chroma(
        collection_name="irs_docs",
        embedding_function=FastAPIEmbeddings(),
        persist_directory=None  # In-memory mode
    )
    return vector_store

def interactive_search(vector_store: Chroma):
    """
    Run an interactive search session.
    
    Args:
        vector_store: Initialized Chroma vector store
    """
    print("\n" + "="*50)
    print("🔍  IRS Document Search")
    print("="*50)
    print("Type your query or 'exit' to quit")
    print("-" * 50)
    
    while True:
        try:
            # Get user query
            query = input("\n❓ Query: ").strip()
            
            # Check for exit conditions
            if query.lower() in ('exit', 'quit', 'q'):
                print("\n👋  Exiting search. Goodbye!")
                break
                
            if not query:
                print("⚠️  Please enter a search query.")
                continue
                
            # Perform the search
            print("\n🔎  Searching...")
            try:
                # Get both documents and their similarity scores
                results = vector_store.similarity_search_with_score(
                    query,
                    k=3  # Return top 3 results
                )
                
                # Display results
                if not results:
                    print("\n❌  No results found.")
                    continue
                    
                print(f"\n✅  Found {len(results)} results:")
                print("-" * 50)
                
                for i, (doc, score) in enumerate(results, 1):
                    print(f"\n📄 Result {i} (Relevance: {1 - score:.2%}):")
                    print("-" * 50)
                    
                    # Truncate long content for display
                    content = doc.page_content
                    max_length = 300
                    if len(content) > max_length:
                        content = content[:max_length] + "..."
                    
                    print(content)
                    print("-" * 50)
                    print(f"📂 Source: {doc.metadata.get('source', 'N/A')}")
                    print(f"📄 Page: {doc.metadata.get('page', 'N/A')}")
                    
            except Exception as e:
                print(f"\n❌  Error during search: {str(e)}")
                
        except KeyboardInterrupt:
            print("\n👋  Exiting search. Goodbye!")
            break
        except Exception as e:
            print(f"\n⚠️  An unexpected error occurred: {str(e)}")
            continue

def main():
    try:
        print("Loading vector store...")
        vector_store = load_vector_store()
        print("✔️  Vector store loaded successfully!")
        interactive_search(vector_store)
    except Exception as e:
        print(f"\n❌  Failed to initialize vector store: {str(e)}")
        sys.exit(1)

if __name__ == "__main__":
    main()