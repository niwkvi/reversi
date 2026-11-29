package reversi

import io.vertx.core.AbstractVerticle
import io.vertx.core.Promise
import io.vertx.core.Vertx
import io.vertx.ext.bridge.PermittedOptions
import io.vertx.ext.web.Router
import io.vertx.ext.web.handler.StaticHandler
import io.vertx.ext.web.handler.sockjs.SockJSBridgeOptions
import io.vertx.ext.web.handler.sockjs.SockJSHandler

// Each online game is a room; players publish moves to "room.<code>" and receive the other side's moves.
// The game itself runs in the browser (see webroot/js), the server only serves files and relays messages.
private const val ROOM_ADDRESS = "room\\.[a-z0-9]{4,16}"

class Server(private val port: Int = System.getenv("PORT")?.toIntOrNull() ?: 8888) : AbstractVerticle() {

  override fun start(startPromise: Promise<Void>) {
    val router = Router.router(vertx)

    // always revalidate, so a browser never runs stale js after an update
    router.route().handler {
      it.response().putHeader("Cache-Control", "no-cache")
      it.next()
    }

    val bridge = SockJSBridgeOptions()
      .addInboundPermitted(PermittedOptions().setAddressRegex(ROOM_ADDRESS))
      .addOutboundPermitted(PermittedOptions().setAddressRegex(ROOM_ADDRESS))
    router.route("/eventbus/*").subRouter(SockJSHandler.create(vertx).bridge(bridge))

    router.route("/*").handler(StaticHandler.create("webroot").setCachingEnabled(false))

    vertx.createHttpServer()
      .requestHandler(router)
      .listen(port)
      .onSuccess {
        println("Reversi is running on http://localhost:${it.actualPort()}/")
        startPromise.complete()
      }
      .onFailure(startPromise::fail)
  }
}

fun main() {
  Vertx.vertx().deployVerticle(Server())
}
