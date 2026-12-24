# How Spring Boot starts, and where common-vault-starter steps in

## Notes: Before you start

- Blue text is a cue for you. Don’t read it aloud.
- The bright paragraph is the one to read now.
- Each paragraph reveals the next part of the slide.
- HikariCP: hi-KAH-ree C P
- application.yml: application dot yammel
- vault://: vault colon slash slash
- Example in this talk: one app with a static database role

## How Spring Boot starts
> Introduce yourself, then start.

Hello everyone. When you start a Spring Boot app, you write one line: SpringApplication.run. Moments later, dozens of beans exist, and you never wrote most of them.

Today we’ll follow one startup, from that first line to ready. We’ll see who acts, when, and why. And we’ll see where our own common-vault-starter steps in.

## The password is known before the context exists

With common-vault-starter, something strange happens. The app already knows its database password before the application context exists.

How can that be, if the context is what holds all the beans? That’s the question behind this talk.

## Background: recipes and beans
> Take your time here. Everything else builds on this slide.

First, some background. A bean definition is a recipe. It says which class to use, what it depends on, and how to build it. It isn’t an object yet.

A bean is the object built from that recipe.

The application context holds the recipes, and builds the beans in the right order.

So there are two places to step in. A bean factory post-processor works on the recipes, before the regular beans are built.

A bean post-processor works on the objects, one by one, while each is being built. Keep those two apart, and the rest is easy.

## Six stages inside run()

Now the map. Inside run, Spring Boot goes through six stages, always in this order.

One: it prepares the environment, which means all your settings. Two: it creates an empty context, and receives anything that was built early.

Three: it collects the recipes. This is where auto-configuration lives. Four: it lines up the bean post-processors.

Five: it builds the beans. And six: the app is ready.

Our starter steps in at stages one, three, four and five. Let’s walk through them.

## Vault is needed before any bean exists

Stage one. Spring Boot reads application.yml, and finds this line: import vault://.

That’s a puzzle. To read from Vault we need a client, a login and a token. Normally, those would be beans.

But there’s no context yet, so there are no beans.

## The bootstrap registry comes first

Spring Boot’s answer is the bootstrap registry. It’s a small, temporary store that exists from the first moments of run.

You register a type, together with a function that can build it. Nothing is built until someone asks.

After that, everyone who asks gets the same instance.

## Who understands vault:// ?

But who understands the address vault://? Boot looks in spring.factories, a text file inside the jars, and loads every location resolver listed there. Spring Cloud Vault lists one, and so does our starter.

Ours has order zero, so it’s asked first. And it claims exactly the plain vault:// import.

## The lease mode is set during the import

Our resolver lets Spring Cloud Vault do the normal work. Then it swaps in one thing: its own description of the database role. That description sets the lease mode.

By default, a dynamic role is set to rotate, so its user is replaced before it ends.

A static role keeps the same user, and has no lease to rotate. That’s the one we follow today.

> Point at the second lease.

And it has to happen here, before the first read. If a bean registered the role again later, there would be a second lease for the same database.

## Vault is read before any context exists

Now the loader runs. It fills the registry with functions for a Vault client, a session manager and a lease container.

The lease container is asked for, so it gets built. It needs the session manager, which logs in to Vault and gets a token.

Then it reads the database role. The username and password land in the environment, as ordinary Spring properties.

> Pause. This answers the question from the start.

And still, there is no application context.

## Handing over the finished objects

Stage two. Boot creates the application context. It holds none of your beans yet.

The bootstrap registry has done its job, so Boot closes it. Closing it sends one event, and Spring Cloud Vault is listening.

It takes the objects it already built, and registers each one in the context as a ready-made singleton.

The same session manager, the same token, the same lease. No second login.

## Ready-made objects skip the gates

One detail matters here. A normal bean passes through the bean post-processors while it’s being built.

A ready-made singleton is already finished, so the post-processors never see it.

So our starter follows these objects in another way: it listens to their events.

## Where auto-configuration comes from

Stage three: collecting recipes. The context starts its refresh, and a factory post-processor called ConfigurationClassPostProcessor goes to work.

It starts at your main class, and scans your own packages.

SpringBootApplication also switches on auto-configuration. That part is deferred: it waits until your own recipes are in.

Then it reads one file from every jar: AutoConfiguration.imports. Each line names a configuration class.

## Two lists, for two moments

So there are two lists. spring.factories names the helpers that are needed before the context.

AutoConfiguration.imports names the recipes for inside the context.

Our starter is in both, because it has work to do at both moments.

## Conditions decide what stays
> One condition at a time.

Being on the list isn’t enough. Each class, and each recipe in it, has to pass its conditions.

Is Spring Vault’s session manager on the classpath? Yes. Is the starter switched off? No. Is the database part switched on? Yes.

Next, the starter’s own condition: is this role static or dynamic? Here it’s static. The refresher’s recipe stays, and the rotator’s is dropped.

ConditionalOnMissingBean asks one more thing: has the app already defined its own? If you write your own credential updater, ours steps aside.

## Nothing is created twice

Vault’s own auto-configuration asks the same question. Is there already a session manager?

Yes, the one that was handed over in stage two. So it doesn’t create another.

That’s why the order is declared. Ours comes after Vault’s configuration, and before the DataSource configuration.

## Post-processors are built first

At the end of stage three we have plenty of recipes, and very few objects.

Stage four. Spring picks out the bean post-processors, and builds those first. They have to be ready before the beans they work on.

They stand in a line: priority ordered first, then ordered, then the rest. One of them is ours, the HikariRetryConfigurer.

## The road every bean travels
> Follow the bean from left to right.

Stage five: building the beans. Every regular bean travels the same road.

The constructor runs, and Spring passes in the dependencies and fills in the properties.

Then comes the first gate: before initialization. Here, for example, Boot copies your YAML settings into configuration properties beans.

Next, the bean’s own setup method: afterPropertiesSet.

Then the second gate: after initialization. Here a bean can be wrapped. That’s how Transactional works: the context keeps a proxy, with your object inside it.

## Three ways to enhance a bean

So there are three ways to enhance a bean. You can change its recipe, before anything is built.

You can change the object, while it’s being built.

Or you can replace it with a wrapper, at the second gate.

## The pool gets a new login step

Now watch our starter on that road. The credential updater needs the DataSource. If that isn’t built yet, Spring builds it now.

Boot creates the Hikari pool. Its username and password come from the environment, where Vault’s answer was stored in stage one.

At the second gate, our post-processor recognizes the pool, and changes one part inside: how it logs in to the database.

The pool itself isn’t replaced. Your app still gets the same HikariDataSource. And the timing is exact: this has to happen before the pool opens its first connection.

## One refused login, one retry

The new part is a retry wrapper. Say someone changed the password, and PostgreSQL refuses a login.

The wrapper asks for the current password from Vault, and tries once more. The caller just sees a connection that took a little longer.

It has limits. It retries once, and only logins, never your SQL.

## Each bean pulls in the next

With the pool ready, the updater is finished. Next comes the credential binding.

Its constructor applies Vault’s login to the pool, and it fails right there if something is missing. A broken setup stops at startup, not later.

Then the refresher. In afterPropertiesSet, it reads Vault once, and sets a timer for its next check.

The refresher passes the second gate too. Our post-processor sees it, and remembers it. Now the retry wrapper knows who to ask.

## After every bean exists

When all the singletons are built, Spring makes one last round: afterSingletonsInstantiated.

The token watcher waits for exactly this. Now it subscribes to the session manager’s login events. And then, stage six: the app is ready.

## One day, Vault changes the password

Here’s what all that preparation buys. One day, Vault changes the password.

The timer fires, and the refresher reads the new one.

The running pool switches over. New connections use the new password, and nobody restarts anything.

## The whole design in one picture
> Slow down. This is the summary.

So here’s the whole design. Before the context, the resolver picks the lease mode, and the bootstrap registry holds the Vault objects.

While collecting recipes, conditions keep only what this app needs.

While building beans, a post-processor adds the retry, and the refresher sets its timer. At the end, the watcher starts to listen.

Each part acts at the moment when what it needs is ready. That’s how the starter works, and it’s a good pattern for your own.

## Thank you
> Smile, pause, then invite questions.

Thank you. I’m happy to take questions.

## Notes: Likely questions

> Why not read Vault from a normal bean?

The DataSource settings must be in the environment before the beans that use them are built. The import runs early enough. A bean doesn’t.

> What is the difference between the two kinds of post-processor?

A bean factory post-processor changes recipes. A bean post-processor changes objects.

> Can I use a pool other than HikariCP?

Yes, if you provide your own DatabaseCredentialUpdater bean. The refused-login retry is only available with HikariCP.

> Does a password change break running queries?

No. Busy connections finish their work, and close when they are returned to the pool.

> What if my own bean needs the DataSource first?

Then the pool is built earlier than on the slide. The retry is still added at the same gate.

> What happens if Vault is down when the refresher reads?

The app keeps its current login, and tries again after the retry interval.
