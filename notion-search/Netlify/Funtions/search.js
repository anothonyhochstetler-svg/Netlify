exports.handler = async function(event) {

  // Dynamic import fetch for Netlify functions
  const fetch = (...args) =>
    import('node-fetch').then(({default: fetch}) => fetch(...args));

  // Get query from URL parameter
  const query = event.queryStringParameters.q || "";

  if(!query){
    return {
      statusCode: 400,
      body: JSON.stringify({error: "No query provided"})
    };
  }

  try {
    // Call Notion API
    const response = await fetch("https://api.notion.com/v1/search", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.NOTION_TOKEN}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        query: query,
        page_size: 10
      })
    });

    const data = await response.json();

    // Format results
    const results = data.results.map(item => {
      let title = "Untitled";

      // Works for database pages with title property
      if(item.properties){
        const prop = Object.values(item.properties).find(p => p.type === "title");
        if(prop && prop.title.length){
          title = prop.title[0].plain_text;
        }
      }

      // Some pages may have plain title
      if(item.title && item.title.length){
        title = item.title[0].plain_text;
      }

      return {
        title,
        url: item.url
      };
    });

    return {
      statusCode: 200,
      body: JSON.stringify({results})
    };

  } catch (err) {
    console.error("Notion API error:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({error: "Notion API error"})
    };
  }
};