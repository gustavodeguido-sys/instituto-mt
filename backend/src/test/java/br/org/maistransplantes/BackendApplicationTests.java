package br.org.maistransplantes;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

@SpringBootTest
class BackendApplicationTests {

	@Test
	void contextLoads() {
	}

	// Só para gerar o hash uma vez. Apague depois, a senha não deve ficar no
	// código.
	@Test
	void gerarHash() {
		System.out.println(new BCryptPasswordEncoder().encode("gustav025"));
	}
}
//$2a$10$q.qNyeXww56t3mEeN15ch.97qqGMH3ruGv7.T74.YIHmCOu3RiRn.
