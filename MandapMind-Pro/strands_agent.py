"""One isolated Strands conversation per planner request. No event store access."""
import json
import sys
from strands import Agent
from strands.models.ollama import OllamaModel


def interpret(request):
    class PlannerModel(OllamaModel):
        def format_request(self, *args, **kwargs):
            payload = super().format_request(*args, **kwargs)
            payload["format"] = request["schema"]
            return payload

    model = PlannerModel(
        host="http://127.0.0.1:11434",
        model_id=request["model"],
        ollama_client_args={"timeout": 90, "trust_env": False},
        temperature=0, max_tokens=320, options={"num_ctx": 2048},
    )
    agent = Agent(
        model=model, callback_handler=None,
        system_prompt="""You translate wedding seating requests to JSON actions.
Use only numbers explicitly given, in order. One action per instruction.
Close tables 1 and 2 => {"actions":[{"type":"close","ids":[1,2]}]}
Reopen table 3 => {"actions":[{"type":"open","ids":[3]}]}
Keep family 42 warm => {"actions":[{"type":"warm","ids":[42]}]}
Wheelchair access for family 6 => {"actions":[{"type":"access","ids":[6]}]}
Separate families 4 and 7 => {"actions":[{"type":"apart","ids":[4,7]}]}
Where is family 21? => {"actions":[{"type":"find","ids":[21]}]}
Add a family of 8 => {"actions":[{"type":"add","ids":[8]}]}
Use report for statistics, arrange for re-planning, unknown for ambiguous,
negated or unrelated instructions. These three take empty ids. JSON only.""",
    )
    result = agent(request["text"])
    return json.loads(str(result))["actions"]


if __name__ == "__main__":
    request = json.loads(sys.stdin.buffer.read().decode("utf-8"))
    print(json.dumps(interpret(request)))
