package reversi

import io.vertx.core.Vertx
import io.vertx.core.http.HttpMethod
import io.vertx.junit5.VertxExtension
import io.vertx.junit5.VertxTestContext
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith

private const val PORT = 18888

@ExtendWith(VertxExtension::class)
class ServerTest {

  @BeforeEach
  fun deploy(vertx: Vertx, ctx: VertxTestContext) {
    vertx.deployVerticle(Server(PORT)).onComplete(ctx.succeedingThenComplete())
  }

  private fun get(vertx: Vertx, path: String) = vertx.createHttpClient()
    .request(HttpMethod.GET, PORT, "localhost", path)
    .compose { it.send() }
    .compose { res -> res.body().map { res.statusCode() to it.toString() } }

  @Test
  fun `serves every page`(vertx: Vertx, ctx: VertxTestContext) {
    val pages = listOf("/", "/play.html", "/game.html", "/rules.html", "/about.html")
    val checks = ctx.checkpoint(pages.size)
    for (page in pages) {
      get(vertx, page).onComplete(
        ctx.succeeding { (status, body) ->
          ctx.verify {
            assertEquals(200, status, page)
            assertTrue(body.contains("Reversi"), page)
          }
          checks.flag()
        },
      )
    }
  }

  @Test
  fun `serves the game scripts`(vertx: Vertx, ctx: VertxTestContext) {
    val scripts = listOf("/js/rules.js", "/js/bot.js", "/js/net.js", "/js/game.js", "/css/style.css")
    val checks = ctx.checkpoint(scripts.size)
    for (script in scripts) {
      get(vertx, script).onComplete(
        ctx.succeeding { (status, _) ->
          ctx.verify { assertEquals(200, status, script) }
          checks.flag()
        },
      )
    }
  }

  @Test
  fun `unknown page is 404`(vertx: Vertx, ctx: VertxTestContext) {
    get(vertx, "/nope").onComplete(
      ctx.succeeding { (status, _) ->
        ctx.verify { assertEquals(404, status) }
        ctx.completeNow()
      },
    )
  }
}
