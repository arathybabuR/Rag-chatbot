from typing import List

from langchain_core.messages import AIMessage, HumanMessage
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.runnables import RunnableLambda
from langchain_google_genai import ChatGoogleGenerativeAI

from .config import settings
from .retriever import hybrid_retrieve

SYSTEM_TEMPLATE = """You are a helpful assistant that answers questions strictly based on the provided document context.

If the answer is not in the context, say: "I don't have enough information in the provided documents to answer that."
Never make up information.

Context:
{context}"""

prompt = ChatPromptTemplate.from_messages(
    [
        ("system", SYSTEM_TEMPLATE),
        MessagesPlaceholder(variable_name="chat_history"),
        ("human", "{question}"),
    ]
)


def _format_docs(docs) -> str:
    return "\n\n---\n\n".join(doc.page_content for doc in docs)


def build_chain(collection_name: str = "default"):
    llm = ChatGoogleGenerativeAI(
        model=settings.gemini_model,
        google_api_key=settings.google_api_key,
        streaming=True,
        temperature=0,
    )

    def retrieve_and_format(inputs: dict) -> dict:
        docs = hybrid_retrieve(inputs["question"], collection_name)
        return {
            "context": _format_docs(docs),
            "question": inputs["question"],
            "chat_history": inputs.get("chat_history", []),
            "source_documents": docs,
        }

    chain = RunnableLambda(retrieve_and_format) | {
        "answer": prompt | llm | StrOutputParser(),
        "source_documents": RunnableLambda(lambda x: x["source_documents"]),
    }

    return chain


def history_to_messages(history: List[dict]) -> List:
    messages = []
    for turn in history:
        messages.append(HumanMessage(content=turn["human"]))
        messages.append(AIMessage(content=turn["ai"]))
    return messages
